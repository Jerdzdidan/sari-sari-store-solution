<?php

namespace App\Services;

use App\Enums\LaundryStatus;
use App\Enums\LaundryUnit;
use App\Enums\PaidWith;
use App\Models\Customer;
use App\Models\LaundryOrder;
use App\Models\LaundryPrice;
use App\Models\Payment;
use App\Models\Store;
use App\Models\User;
use App\Services\Concerns\CountsCentavos;
use DateTimeInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** The only code that saves laundry orders and what is paid for them. */
class LaundryService
{
    use CountsCentavos;

    /**
     * Take in laundry and give it the next claim number of the shop.
     *
     * @param  Customer  $customer  Also saved when they are new, or have a new mobile number.
     * @param  array<int, string>  $quantities  The kilos, loads or pieces, by the id of their price.
     * @param  array{bags: int, note: string|null, due_at: DateTimeInterface}  $details
     * @param  string|null  $shownTotal  What the staff saw, to catch a price that changed meanwhile.
     *
     * @throws ValidationException
     */
    public function take(User $user, Customer $customer, array $quantities, array $details, ?string $shownTotal = null): LaundryOrder
    {
        return DB::transaction(function () use ($user, $customer, $quantities, $details, $shownTotal): LaundryOrder {
            // Locked first, so two orders at the same moment can not get the same number.
            $store = Store::query()->lockForUpdate()->findOrFail($user->store_id);
            $prices = LaundryPrice::query()->where('store_id', $store->id)->orderBy('id')->findMany(array_keys($quantities));

            if ($prices->isEmpty() || $prices->count() !== count($quantities)) {
                throw ValidationException::withMessages(['items' => 'A service in this order is no longer on the price list.']);
            }

            $items = $prices->map(function (LaundryPrice $price) use ($quantities): array {
                $quantity = $quantities[$price->id];

                if ($price->unit !== LaundryUnit::Kilo && (float) $quantity !== floor((float) $quantity)) {
                    throw ValidationException::withMessages(['items' => "{$price->name} is counted in whole numbers."]);
                }

                // Kilos have two decimals too, so whole hundredths keep this exact.
                $charged = max($this->centavos($quantity), $this->centavos($price->minimum));

                return [
                    ...$price->only('name', 'unit', 'price'),
                    'quantity' => $quantity,
                    'amount' => $this->pesos(intdiv($charged * $this->centavos($price->price) + 50, 100)),
                ];
            });
            $total = $items->sum(fn (array $item): int => $this->centavos($item['amount']));

            if ($shownTotal !== null && $this->centavos($shownTotal) !== $total) {
                throw ValidationException::withMessages(['items' => 'A price has changed. Check the new total and save again.']);
            }

            $customer->store_id ??= $store->id;
            $customer->save();

            $order = new LaundryOrder;
            $order->forceFill([
                ...$details,
                'store_id' => $store->id,
                // Locked too, or MySQL could answer with what was there before the lock above.
                'number' => 1 + (int) LaundryOrder::query()->where('store_id', $store->id)->lockForUpdate()->max('number'),
                'customer_id' => $customer->id,
                'user_id' => $user->id,
                'total' => $this->pesos($total),
                'status' => LaundryStatus::Received,
            ])->save();
            $order->items()->createMany($items);

            return $order;
        }, attempts: 3);
    }

    /**
     * Take an order that is still in the shop to another step, or back when someone tapped the wrong one.
     *
     * @throws ValidationException
     */
    public function move(LaundryOrder $order, LaundryStatus $status): void
    {
        DB::transaction(function () use ($order, $status): void {
            $order = $this->lockOpen($order);
            $order->status = $status;
            $order->ready_at = $status === LaundryStatus::Ready ? $order->ready_at ?? now() : null;
            $order->save();
        }, attempts: 3);
    }

    /**
     * Take a payment while the laundry is still in the shop.
     *
     * @throws ValidationException
     */
    public function pay(LaundryOrder $order, User $user, string $amount, PaidWith $paidWith = PaidWith::Cash): Payment
    {
        return DB::transaction(
            fn (): Payment => $this->receive($this->lockOpen($order), $user, $amount, $paidWith),
            attempts: 3,
        );
    }

    /**
     * Hand the laundry over. What is not paid by then is utang.
     *
     * @param  string|null  $shownUtang  What the staff saw, to catch a payment that changed meanwhile.
     *
     * @throws ValidationException
     */
    public function claim(LaundryOrder $order, User $user, string $amount = '0', PaidWith $paidWith = PaidWith::Cash, ?string $shownUtang = null): void
    {
        DB::transaction(function () use ($order, $user, $amount, $paidWith, $shownUtang): void {
            $order = $this->lockOpen($order);

            if ($this->centavos($amount) > 0) {
                $this->receive($order, $user, $amount, $paidWith);
            }

            if ($shownUtang !== null && $this->centavos($shownUtang) !== $this->unpaid($order)) {
                throw ValidationException::withMessages(['amount' => 'What is left to pay has changed. Check it and save again.']);
            }

            $order->status = LaundryStatus::Claimed;
            $order->claimed_at = now();
            $order->claimed_by = $user->id;
            $order->save();
        }, attempts: 3);
    }

    /**
     * For an order that was handed over by mistake in the app, and is still in the shop.
     *
     * @throws ValidationException
     */
    public function unclaim(LaundryOrder $order): void
    {
        DB::transaction(function () use ($order): void {
            $order = LaundryOrder::query()->lockForUpdate()->findOrFail($order->id);

            if ($order->status !== LaundryStatus::Claimed) {
                throw ValidationException::withMessages(['order' => 'This order was not handed over.']);
            }

            $order->status = LaundryStatus::Ready;
            $order->ready_at ??= now();
            $order->claimed_at = null;
            $order->claimed_by = null;
            $order->save();
        }, attempts: 3);
    }

    /**
     * Give back what was paid. The order stays in the list, marked as cancelled.
     *
     * @throws ValidationException
     */
    public function cancel(LaundryOrder $order): void
    {
        DB::transaction(function () use ($order): void {
            $order = LaundryOrder::query()->lockForUpdate()->findOrFail($order->id);

            if ($order->status === LaundryStatus::Cancelled) {
                throw ValidationException::withMessages(['order' => 'This order was already cancelled.']);
            }

            $order->payments()->whereNull('undone_at')->update(['undone_at' => now()]);
            $order->status = LaundryStatus::Cancelled;
            $order->save();
        }, attempts: 3);
    }

    /**
     * Locked, so two payments at the same time can not both use the old amount.
     *
     * @throws ValidationException
     */
    private function lockOpen(LaundryOrder $order): LaundryOrder
    {
        $order = LaundryOrder::query()->lockForUpdate()->findOrFail($order->id);

        if (! in_array($order->status, LaundryStatus::OPEN, true)) {
            throw ValidationException::withMessages([
                'order' => $order->status === LaundryStatus::Claimed ? 'This order was already handed over.' : 'This order was cancelled.',
            ]);
        }

        return $order;
    }

    /**
     * @throws ValidationException
     */
    private function receive(LaundryOrder $order, User $user, string $amount, PaidWith $paidWith): Payment
    {
        $unpaid = $this->unpaid($order);

        if ($this->centavos($amount) > $unpaid) {
            throw ValidationException::withMessages(['amount' => 'Only ₱'.number_format($unpaid / 100, 2).' is left to pay.']);
        }

        $payment = $order->payments()->make(['user_id' => $user->id, 'amount' => $amount, 'paid_with' => $paidWith]);
        $payment->store_id = $order->store_id;
        $payment->customer_id = $order->customer_id;
        $payment->save();

        return $payment;
    }

    /** In centavos. */
    private function unpaid(LaundryOrder $order): int
    {
        return $this->centavos($order->total)
            - $this->centavos((string) $order->payments()->whereNull('undone_at')->sum('amount'));
    }
}
