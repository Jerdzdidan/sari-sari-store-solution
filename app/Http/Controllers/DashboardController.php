<?php

namespace App\Http\Controllers;

use App\Enums\MovementType;
use App\Models\Product;
use App\Models\StockMovement;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $days = $request->integer('days') === 30 ? 30 : 7;
        $start = CarbonImmutable::today()->subDays($days - 1);

        return Inertia::render('dashboard', [
            'days' => $days,
            'flow' => $this->flow($start, $days),
            'wentOutBefore' => $this->wentOut($start->subDays($days), $start),
            'fastMovers' => StockMovement::query()
                ->trade()
                ->where('stock_movements.type', MovementType::Out)
                ->where('stock_movements.created_at', '>=', $start)
                ->join('products', 'products.id', '=', 'stock_movements.product_id')
                ->groupBy('products.id', 'products.name')
                ->selectRaw('products.id, products.name, abs(sum(quantity_change)) as total')
                ->orderByDesc('total')
                ->orderBy('products.name')
                ->limit(5)
                ->toBase()
                ->get(),
            'productCount' => Product::query()->active()->count(),
            // Based on cost, which staff may not see.
            'stockValue' => $request->user()->isAdmin()
                ? (float) Product::query()->active()->sum(DB::raw('stock * cost'))
                : null,
            'restock' => Product::query()
                ->active()
                ->needsRestock()
                ->orderBy('stock')
                ->orderBy('name')
                ->limit(50)
                ->get(),
            'movements' => StockMovement::query()
                ->with(['product:id,name', 'user:id,name'])
                ->latest('id')
                ->limit(6)
                ->get(),
        ]);
    }

    /**
     * Pieces in and out for each day, with the quiet days as zeros.
     *
     * @return list<array{date: string, in: int, out: int}>
     */
    private function flow(CarbonImmutable $start, int $days): array
    {
        $totals = StockMovement::query()
            ->trade()
            ->where('created_at', '>=', $start)
            ->groupByRaw('date(created_at), type')
            ->selectRaw('date(created_at) as day, type, abs(sum(quantity_change)) as total')
            ->toBase()
            ->get()
            ->mapWithKeys(fn (object $row) => ["{$row->day} {$row->type}" => (int) $row->total]);

        return array_map(function (int $offset) use ($start, $totals): array {
            $day = $start->addDays($offset)->toDateString();

            return ['date' => $day, 'in' => $totals["{$day} in"] ?? 0, 'out' => $totals["{$day} out"] ?? 0];
        }, range(0, $days - 1));
    }

    private function wentOut(CarbonImmutable $from, CarbonImmutable $until): int
    {
        return -(int) StockMovement::query()
            ->trade()
            ->where('type', MovementType::Out)
            ->where('created_at', '>=', $from)
            ->where('created_at', '<', $until)
            ->sum('quantity_change');
    }
}
