<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePaymentRequest;
use App\Models\Store;
use App\Models\StorePayment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

/**
 * The monthly fee of a store. Every payment moves its due date forward.
 */
class StorePaymentController extends Controller
{
    public function store(StorePaymentRequest $request, Store $store): RedirectResponse
    {
        $payment = $this->once($request, StorePayment::class, 'amount', function () use ($request, $store): StorePayment {
            // Locked first, so two payments at the same time both move the due date.
            $locked = Store::query()->lockForUpdate()->findOrFail($store->id);
            abort_if($locked->due_on === null, 403, 'This store has no monthly fee.');

            $payment = $locked->payments()->create([
                ...$request->safe()->only('amount', 'months'),
                'due_before' => $locked->due_on,
            ]);
            $locked->update(['due_on' => $locked->due_on->addMonthsNoOverflow($payment->months)]);

            return $payment;
        }, fn (StorePayment $payment): bool => $payment->store_id === $store->id
            && $payment->months === $request->integer('months')
            && (float) $payment->amount === $request->float('amount'));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$store->name} paid ₱".number_format((float) $payment->amount, 2),
            'action' => ['label' => 'Undo', 'method' => 'patch', 'url' => route('stores.payments.undo', [$store, $payment], absolute: false)],
        ]);

        return back();
    }

    /**
     * The payment stays in the list, marked as undone.
     */
    public function undo(Store $store, StorePayment $payment): RedirectResponse
    {
        DB::transaction(function () use ($store, $payment): void {
            $locked = Store::query()->lockForUpdate()->findOrFail($store->id);
            $payment->refresh();

            // A second tap must not take the months back twice.
            if ($payment->undone_at !== null) {
                return;
            }

            $payment->undone_at = now();
            $payment->save();

            // After the 31st was cut to the 28th, counting back would not find the 31st again.
            $isNewest = $locked->due_on?->equalTo($payment->due_before->addMonthsNoOverflow($payment->months));
            $locked->update(['due_on' => $isNewest
                ? $payment->due_before
                : $locked->due_on?->subMonthsNoOverflow($payment->months)]);
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Payment undone']);

        return back();
    }
}
