<?php

namespace App\Http\Controllers;

use App\Http\Requests\PaymentRequest;
use App\Models\Customer;
use App\Models\Payment;
use App\Services\SaleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PaymentController extends Controller
{
    public function store(PaymentRequest $request, Customer $customer, SaleService $sales): RedirectResponse
    {
        $payment = $this->once($request, Payment::class, 'amount',
            fn (): Payment => $sales->pay($customer, $request->user(), $request->string('amount')->toString()),
            fn (Payment $payment): bool => $payment->customer_id === $customer->id
                && (float) $payment->amount === $request->float('amount'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$customer->name} paid ₱".number_format((float) $payment->amount, 2),
            'action' => ['label' => 'Undo', 'method' => 'patch', 'url' => route('payments.undo', $payment, absolute: false)],
        ]);

        return back();
    }

    /**
     * The payment stays in the list, marked as undone.
     */
    public function undo(Request $request, Payment $payment): RedirectResponse
    {
        abort_unless($request->user()->isAdmin() || $payment->user_id === $request->user()->id, 403);

        $payment->undone_at ??= now();
        $payment->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Payment undone']);

        return back();
    }
}
