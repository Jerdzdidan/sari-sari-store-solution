<?php

namespace App\Http\Controllers;

use App\Enums\LaundryStatus;
use App\Enums\PaidWith;
use App\Http\Requests\LaundryOrderRequest;
use App\Http\Requests\PaymentRequest;
use App\Models\Customer;
use App\Models\LaundryOrder;
use App\Models\LaundryPrice;
use App\Models\Payment;
use App\Services\LaundryService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LaundryController extends Controller
{
    /**
     * Everything that is in the shop now, the most urgent first. This is the home page of a laundry shop.
     */
    public function index(Request $request): Response
    {
        return Inertia::render('laundry/index', [
            'fee' => $request->user()->feeNotice(),
            // shortcut: sends every order in the shop at once, page them when a shop keeps over 300.
            'orders' => LaundryOrder::query()
                ->whereIn('status', LaundryStatus::OPEN)
                ->with(['items', 'customer:id,name,mobile'])
                ->withPaid()
                ->orderBy('due_at')
                ->orderBy('id')
                ->get(),
        ]);
    }

    /**
     * What left the shop, to look up later when a customer asks.
     */
    public function claimed(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();

        return Inertia::render('laundry/claimed', [
            'search' => $search,
            'orders' => Inertia::scroll(fn () => LaundryOrder::query()
                ->whereNotIn('status', LaundryStatus::OPEN)
                ->when($search !== '', fn (Builder $query) => $query->where(fn (Builder $query) => $query
                    ->where('number', ctype_digit($search) ? $search : null)
                    ->orWhereHas('customer', fn (Builder $query) => $query->whereLike('name', "%{$search}%"))))
                ->with(['items', 'customer:id,name,mobile'])
                ->withPaid()
                ->latest('updated_at')
                ->latest('id')
                ->paginate(50)
                ->withQueryString()),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('laundry/create', [
            'prices' => LaundryPrice::query()->orderBy('id')->get(),
            // shortcut: sends every customer at once, load them by search when a shop has over 1,000.
            'customers' => Customer::query()->withBalance()->orderBy('name')->get(),
            'today' => today()->toDateString(),
        ]);
    }

    public function store(LaundryOrderRequest $request, LaundryService $laundry): RedirectResponse
    {
        /** @var array<int, string> $quantities */
        $quantities = $request->collect('items')->pluck('quantity', 'price_id')->map(strval(...))->all();
        $details = [
            'bags' => $request->integer('bags'),
            'note' => $request->validated('note'),
            'due_at' => CarbonImmutable::parse($request->validated('due_at')),
        ];
        $name = $request->validated('customer_name');

        $order = $this->once($request, LaundryOrder::class, 'items', function () use ($request, $laundry, $quantities, $details, $name): LaundryOrder {
            // Made again for every try, because a try that failed leaves someone who was never saved.
            $customer = $name === null
                ? Customer::query()->whereKey($request->validated('customer_id'))->firstOrFail()
                : new Customer(['name' => $name]);

            if ($request->filled('mobile')) {
                $customer->mobile = $request->validated('mobile');
            }

            $order = $laundry->take($request->user(), $customer, $quantities, $details, $request->string('total')->toString());

            if ($request->filled('amount')) {
                $laundry->pay($order, $request->user(), $request->string('amount')->toString(), $this->paidWith($request));
            }

            return $order;
        }, fn (LaundryOrder $order): bool => (float) $order->total === $request->float('total')
            && (float) $order->payments()->kept()->sum('amount') === $request->float('amount')
            && $order->only('bags', 'note', 'due_at') == $details
            && ($name === null
                ? $order->customer_id == $request->validated('customer_id')
                : $order->customer->name === $name));

        Inertia::flash('toast', ['type' => 'success', 'message' => "No. {$order->number} saved. Write the number on the stub and the bags"]);

        return to_route('laundry.show', $order);
    }

    public function show(LaundryOrder $order): Response
    {
        return Inertia::render('laundry/show', [
            'order' => LaundryOrder::query()
                ->with([
                    'items', 'customer:id,name,mobile', 'user:id,name', 'claimer:id,name', 'payments.user:id,name',
                ])
                ->withPaid()
                ->findOrFail($order->id),
        ]);
    }

    /**
     * Move an order to another step while it is in the shop.
     */
    public function update(Request $request, LaundryOrder $order, LaundryService $laundry): RedirectResponse
    {
        $request->validate(['status' => ['required', Rule::enum(LaundryStatus::class)->only(LaundryStatus::OPEN)]]);
        $status = LaundryStatus::from($request->string('status')->toString());
        $before = $order->status;

        $laundry->move($order, $status);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "No. {$order->number} is ".($status === LaundryStatus::Received ? 'waiting' : $status->value),
            'action' => ['label' => 'Undo', 'method' => 'patch', 'url' => route('laundry.update', [$order, 'status' => $before->value], absolute: false)],
        ]);

        return back();
    }

    public function pay(PaymentRequest $request, LaundryOrder $order, LaundryService $laundry): RedirectResponse
    {
        $payment = $this->once($request, Payment::class, 'amount',
            fn (): Payment => $laundry->pay($order, $request->user(), $request->string('amount')->toString(), $this->paidWith($request)),
            fn (Payment $payment): bool => $payment->laundry_order_id === $order->id
                && (float) $payment->amount === $request->float('amount')
                && $payment->paid_with === $this->paidWith($request),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => '₱'.number_format((float) $payment->amount, 2)." paid for no. {$order->number}",
            'action' => ['label' => 'Undo', 'method' => 'patch', 'url' => route('payments.undo', $payment, absolute: false)],
        ]);

        return back();
    }

    public function claim(Request $request, LaundryOrder $order, LaundryService $laundry): RedirectResponse
    {
        $request->validate([
            'amount' => ['nullable', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            'paid_with' => ['nullable', 'required_with:amount', Rule::enum(PaidWith::class)],
            // Said out loud, so nobody hands over unpaid laundry without knowing it.
            'utang' => ['required', 'decimal:0,2', 'min:0', 'max:99999999.99'],
        ]);

        $laundry->claim(
            $order,
            $request->user(),
            $request->string('amount')->toString() ?: '0',
            $this->paidWith($request),
            $request->string('utang')->toString(),
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => "No. {$order->number} handed over"]);

        return back();
    }

    public function unclaim(Request $request, LaundryOrder $order, LaundryService $laundry): RedirectResponse
    {
        // It also takes the utang away, so not everyone may do it.
        abort_unless($request->user()->isAdmin() || $order->claimed_by === $request->user()->id, 403);

        $laundry->unclaim($order);

        Inertia::flash('toast', ['type' => 'success', 'message' => "No. {$order->number} is back in the shop"]);

        return back();
    }

    public function cancel(Request $request, LaundryOrder $order, LaundryService $laundry): RedirectResponse
    {
        // The money of laundry that already left can only be given back by an admin.
        abort_unless($request->user()->isAdmin()
            || ($order->user_id === $request->user()->id && $order->status !== LaundryStatus::Claimed), 403);

        $laundry->cancel($order);

        Inertia::flash('toast', ['type' => 'success', 'message' => "No. {$order->number} cancelled"]);

        return back();
    }

    private function paidWith(Request $request): PaidWith
    {
        return $request->enum('paid_with', PaidWith::class) ?? PaidWith::Cash;
    }
}
