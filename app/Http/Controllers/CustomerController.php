<?php

namespace App\Http\Controllers;

use App\Enums\LaundryStatus;
use App\Enums\PaidWith;
use App\Http\Requests\CustomerRequest;
use App\Models\Customer;
use App\Models\LaundryOrder;
use App\Models\Payment;
use App\Models\Sale;
use App\Models\SaleItem;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('customers/index', [
            'customers' => Customer::query()->withBalance()->orderByDesc('balance')->orderBy('name')->get(),
        ]);
    }

    public function store(CustomerRequest $request): RedirectResponse
    {
        $customer = Customer::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$customer->name} added"]);

        return back();
    }

    public function show(Customer $customer): Response
    {
        // shortcut: only the newest 100 of each, page them when someone has more.
        $sales = $customer->sales()->with(['items.product:id,name', 'user:id,name'])->latest('id')->limit(100)->get();
        $payments = $customer->payments()->whereNull('laundry_order_id')->with('user:id,name')->latest('id')->limit(100)->get();
        // Laundry that left the shop before everything was paid.
        $orders = $customer->orders()
            ->where('status', LaundryStatus::Claimed)
            ->withPaid()
            ->with('claimer:id,name')
            ->latest('claimed_at')
            ->limit(100)
            ->get()
            ->filter(fn (LaundryOrder $order): bool => (float) $order->total > (float) $order->paid);

        return Inertia::render('customers/show', [
            'customer' => Customer::query()->withBalance()->findOrFail($customer->id),
            'entries' => $sales
                ->toBase()
                ->map(fn (Sale $sale): array => [
                    'id' => $sale->id,
                    'type' => 'sale',
                    'amount' => $sale->total,
                    'items' => $sale->items->map(fn (SaleItem $item): string => "{$item->quantity} {$item->product->name}")->join(', '),
                    'user' => $sale->user->only('id', 'name'),
                    'created_at' => $sale->created_at,
                    'undone_at' => $sale->cancelled_at,
                ])
                ->concat($payments->map(fn (Payment $payment): array => [
                    'id' => $payment->id,
                    'type' => 'payment',
                    'amount' => $payment->amount,
                    'items' => $payment->paid_with === PaidWith::Gcash ? 'Payment by GCash' : null,
                    'user' => $payment->user->only('id', 'name'),
                    'created_at' => $payment->created_at,
                    'undone_at' => $payment->undone_at,
                ]))
                ->concat($orders->map(fn (LaundryOrder $order): array => [
                    'id' => $order->id,
                    'type' => 'order',
                    'amount' => number_format((float) $order->total - (float) $order->paid, 2, '.', ''),
                    'items' => "Labada no. {$order->number}",
                    'user' => $order->claimer?->only('id', 'name'),
                    'created_at' => $order->claimed_at,
                    'undone_at' => null,
                ]))
                ->sortByDesc('created_at')
                ->values(),
        ]);
    }

    public function update(CustomerRequest $request, Customer $customer): RedirectResponse
    {
        $customer->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Customer saved']);

        return back();
    }
}
