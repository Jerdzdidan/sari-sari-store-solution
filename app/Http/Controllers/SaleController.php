<?php

namespace App\Http\Controllers;

use App\Enums\LaundryStatus;
use App\Enums\PaidWith;
use App\Http\Requests\SaleRequest;
use App\Models\Customer;
use App\Models\LaundryOrder;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use App\Services\SaleService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    /**
     * The sales of one day, with what they add up to.
     */
    public function index(Request $request): Response
    {
        $request->validate(['date' => ['nullable', 'date_format:Y-m-d']]);
        $day = CarbonImmutable::parse($request->string('date')->toString() ?: 'today');

        return Inertia::render('sales/index', [
            'date' => $day->toDateString(),
            'today' => today()->toDateString(),
            'totals' => $this->totals($day, $request->user()),
            'laundry' => Gate::allows('run-laundry') ? $this->laundry($day) : null,
            'sales' => Inertia::scroll(fn () => Sale::query()
                ->with(['items.product:id,name', 'customer:id,name', 'user:id,name'])
                ->whereBetween('created_at', [$day->startOfDay(), $day->endOfDay()])
                ->latest('id')
                ->paginate(50)
                ->withQueryString()),
        ]);
    }

    /**
     * The screen to sell from.
     */
    public function create(): Response
    {
        return Inertia::render('sales/create', [
            // shortcut: sends every product at once, load them by search when a store has over 1,000.
            'products' => Product::query()->active()->orderBy('name')->orderBy('id')->get(),
            'customers' => Customer::query()->withBalance()->orderBy('name')->get(),
        ]);
    }

    public function store(SaleRequest $request, SaleService $sales): RedirectResponse
    {
        /** @var array<int, int> $quantities */
        $quantities = $request->collect('items')->pluck('quantity', 'product_id')->map(intval(...))->all();

        $name = $request->validated('customer_name');

        $sale = $this->once($request, Sale::class, 'items', function () use ($request, $sales, $quantities, $name): Sale {
            $customer = $name === null
                ? Customer::query()->whereKey($request->validated('customer_id'))->first()
                : Customer::create(['name' => $name]);

            return $sales->record($request->user(), $quantities, $customer, $request->string('total')->toString());
        }, fn (Sale $sale): bool => (float) $sale->total === $request->float('total')
            && $sale->items->pluck('quantity', 'product_id')->all() == $quantities
            && ($name === null
                ? $sale->customer_id == $request->validated('customer_id')
                : $sale->customer?->name === $name));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Sale saved, ₱'.number_format((float) $sale->total, 2),
            'action' => ['label' => 'Undo', 'method' => 'patch', 'url' => route('sales.cancel', $sale, absolute: false)],
        ]);

        return back();
    }

    public function cancel(Request $request, Sale $sale, SaleService $sales): RedirectResponse
    {
        abort_unless($request->user()->isAdmin() || $sale->user_id === $request->user()->id, 403);

        $sales->cancel($sale, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Sale cancelled. The goods are back in stock']);

        return back();
    }

    /**
     * @return array{count: int, sales: float, utang: float, paid: float, cash: float, givenBack: float, profit: float|null}
     */
    private function totals(CarbonImmutable $day, User $user): array
    {
        $range = [$day->startOfDay(), $day->endOfDay()];
        $kept = Sale::query()->kept()->whereBetween('created_at', $range);
        $sales = (float) (clone $kept)->sum('total');
        $utang = (float) (clone $kept)->whereNotNull('customer_id')->sum('total');
        $payments = Payment::query()->where('paid_with', PaidWith::Cash);
        $cashSales = Sale::query()->whereNull('customer_id');
        $givenBack = $this->givenBack($cashSales, 'cancelled_at', $range)->sum('total')
            + $this->givenBack($payments, 'undone_at', $range)->sum('amount');

        return [
            'count' => (clone $kept)->count(),
            'sales' => $sales,
            'utang' => $utang,
            'paid' => (float) (clone $payments)->kept()
                ->whereNull('laundry_order_id')
                ->whereBetween('created_at', $range)
                ->sum('amount'),
            // What should be in the cash box from that day. A later cancel gives cash back on its own day.
            'cash' => (float) ($this->received($cashSales, 'cancelled_at', $range)->sum('total')
                + $this->received($payments, 'undone_at', $range)->sum('amount')
                - $givenBack),
            'givenBack' => (float) $givenBack,
            // Based on cost, which staff may not see.
            'profit' => $user->isAdmin()
                ? $sales - (float) SaleItem::query()->whereIn('sale_id', (clone $kept)->select('id'))->sum(DB::raw('quantity * cost'))
                : null,
        ];
    }

    /**
     * What a laundry shop took in on a day, and who paid.
     *
     * @return array{count: int, total: float, gcash: float, utang: float, payments: Collection<int, Payment>}
     */
    private function laundry(CarbonImmutable $day): array
    {
        $range = [$day->startOfDay(), $day->endOfDay()];
        $taken = LaundryOrder::query()->kept()->whereBetween('created_at', $range);
        $claimed = LaundryOrder::query()->where('status', LaundryStatus::Claimed)->whereBetween('claimed_at', $range);
        $gcash = Payment::query()->where('paid_with', PaidWith::Gcash);

        return [
            'count' => (clone $taken)->count(),
            'total' => (float) (clone $taken)->sum('total'),
            'gcash' => (float) ($this->received($gcash, 'undone_at', $range)->sum('amount')
                - $this->givenBack($gcash, 'undone_at', $range)->sum('amount')),
            // Handed over on this day before everything was paid.
            'utang' => (float) ((clone $claimed)->sum('total')
                - Payment::query()->kept()->whereIn('laundry_order_id', (clone $claimed)->select('id'))->sum('amount')),
            // Also those on utang, so every GCash amount leads to a name.
            'payments' => Payment::query()
                ->whereBetween('created_at', $range)
                ->with(['order:id,number', 'customer:id,name', 'user:id,name'])
                ->latest('id')
                ->get(),
        ];
    }

    /**
     * The money that came in on a day and was still there when it ended.
     *
     * @template T of Sale|Payment
     *
     * @param  Builder<T>  $query
     * @param  array{CarbonImmutable, CarbonImmutable}  $range
     * @return Builder<T>
     */
    private function received(Builder $query, string $undoneAt, array $range): Builder
    {
        return $query->clone()
            ->whereBetween('created_at', $range)
            ->where(fn (Builder $query) => $query->whereNull($undoneAt)->orWhere($undoneAt, '>', $range[1]));
    }

    /**
     * The money of earlier days that was given back on this day.
     *
     * @template T of Sale|Payment
     *
     * @param  Builder<T>  $query
     * @param  array{CarbonImmutable, CarbonImmutable}  $range
     * @return Builder<T>
     */
    private function givenBack(Builder $query, string $undoneAt, array $range): Builder
    {
        return $query->clone()
            ->where('created_at', '<', $range[0])
            ->whereBetween($undoneAt, $range);
    }
}
