<?php

namespace App\Services;

use App\Enums\MovementType;
use App\Models\Customer;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The only code that saves sales and utang payments. Amounts are compared in whole centavos,
 * because adding up decimals like 0.1 and 0.2 is not exact.
 */
class SaleService
{
    public function __construct(private StockService $stock) {}

    /**
     * Save a sale and take its goods off the shelf. With a customer it is utang, without one it is cash.
     *
     * @param  array<int, int>  $quantities  The pieces sold, by product id.
     * @param  string|null  $shownTotal  What the seller saw, to catch a price that changed meanwhile.
     *
     * @throws ValidationException
     */
    public function record(User $user, array $quantities, ?Customer $customer = null, ?string $shownTotal = null): Sale
    {
        return DB::transaction(function () use ($user, $quantities, $customer, $shownTotal): Sale {
            // Always locked in the same order, so two sales can not wait for each other.
            $products = Product::query()
                ->where('store_id', $user->store_id)
                ->active()
                ->orderBy('id')
                ->lockForUpdate()
                ->findMany(array_keys($quantities));

            if ($products->isEmpty() || $products->count() !== count($quantities)) {
                throw ValidationException::withMessages(['items' => 'A product in this sale is no longer sold.']);
            }

            foreach ($products as $product) {
                if ($product->stock < $quantities[$product->id]) {
                    throw ValidationException::withMessages([
                        'items' => "Only {$product->stock} left of {$product->name}.",
                    ]);
                }
            }

            $total = $products->sum(fn (Product $product): int => $this->centavos($product->price) * $quantities[$product->id]);

            if ($shownTotal !== null && $this->centavos($shownTotal) !== $total) {
                throw ValidationException::withMessages(['items' => 'A price has changed. Check the new total and save again.']);
            }

            $sale = new Sale;
            $sale->store_id = $products->firstOrFail()->store_id;
            $sale->user_id = $user->id;
            $sale->customer_id = $customer?->id;
            $sale->total = $this->pesos($total);
            $sale->save();

            foreach ($products as $product) {
                $quantity = $quantities[$product->id];

                $sale->items()->create([
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                    'price' => $product->price,
                    'cost' => $product->cost,
                ]);
                $this->stock->record($product, $user, MovementType::Out, $quantity, 'Sold', $sale);
            }

            return $sale;
        }, attempts: 3);
    }

    /**
     * Put the goods back on the shelf. The sale stays in the list, marked as cancelled.
     *
     * @throws ValidationException
     */
    public function cancel(Sale $sale, User $user): void
    {
        DB::transaction(function () use ($sale, $user): void {
            $locked = Sale::query()->with('items.product')->lockForUpdate()->findOrFail($sale->id);

            if ($locked->cancelled_at !== null) {
                throw ValidationException::withMessages(['sale' => 'This sale was already cancelled.']);
            }

            foreach ($locked->items->sortBy('product_id') as $item) {
                $this->stock->record($item->product, $user, MovementType::In, $item->quantity, 'Sale cancelled', $locked);
            }

            $locked->cancelled_at = now();
            $locked->save();
        }, attempts: 3);
    }

    /**
     * @throws ValidationException
     */
    public function pay(Customer $customer, User $user, string $amount): Payment
    {
        return DB::transaction(function () use ($customer, $user, $amount): Payment {
            // Locked first, so two payments at the same time can not both use the old balance.
            Customer::query()->lockForUpdate()->findOrFail($customer->id);
            $balance = Customer::query()->withBalance()->findOrFail($customer->id)->balance;

            if ($this->centavos($amount) > $this->centavos($balance)) {
                throw ValidationException::withMessages(['amount' => "{$customer->name} only owes ₱".number_format(max(0, (float) $balance), 2).'.']);
            }

            $payment = $customer->payments()->make(['user_id' => $user->id, 'amount' => $amount]);
            $payment->store_id = $customer->store_id;
            $payment->save();

            return $payment;
        }, attempts: 3);
    }

    private function centavos(string $pesos): int
    {
        return (int) round((float) $pesos * 100);
    }

    private function pesos(int $centavos): string
    {
        return number_format($centavos / 100, 2, '.', '');
    }
}
