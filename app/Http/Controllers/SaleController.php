<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaleRequest;
use App\Models\Customer;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use App\Services\SaleService;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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

        $sale = DB::transaction(function () use ($request, $sales, $quantities): Sale {
            $name = $request->validated('customer_name');
            $customer = $name === null
                ? Customer::query()->whereKey($request->validated('customer_id'))->first()
                : Customer::create(['name' => $name]);

            return $sales->record($request->user(), $quantities, $customer, $request->string('total')->toString());
        });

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
     * @return array{count: int, sales: float, utang: float, paid: float, cash: float, profit: float|null}
     */
    private function totals(CarbonImmutable $day, User $user): array
    {
        $range = [$day->startOfDay(), $day->endOfDay()];
        $kept = Sale::query()->kept()->whereBetween('created_at', $range);
        $sales = (float) (clone $kept)->sum('total');
        $utang = (float) (clone $kept)->whereNotNull('customer_id')->sum('total');
        $paid = (float) Payment::query()->kept()->whereBetween('created_at', $range)->sum('amount');

        return [
            'count' => (clone $kept)->count(),
            'sales' => $sales,
            'utang' => $utang,
            'paid' => $paid,
            // What should be in the cash box from that day.
            'cash' => $sales - $utang + $paid,
            // Based on cost, which staff may not see.
            'profit' => $user->isAdmin()
                ? $sales - (float) SaleItem::query()->whereIn('sale_id', (clone $kept)->select('id'))->sum(DB::raw('quantity * cost'))
                : null,
        ];
    }
}
