<?php

namespace App\Http\Controllers;

use App\Enums\MovementType;
use App\Http\Requests\StockMovementRequest;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\StockService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockMovementController extends Controller
{
    public function index(Request $request): Response
    {
        $type = MovementType::tryFrom($request->string('type')->toString());

        return Inertia::render('history', [
            'type' => $type,
            'movements' => Inertia::scroll(fn () => StockMovement::query()
                ->with(['product:id,name', 'user:id,name'])
                ->when($type, fn (Builder $query) => $query->where('type', $type))
                ->latest('id')
                ->paginate(30)
                ->withQueryString()),
        ]);
    }

    public function store(StockMovementRequest $request, Product $product, StockService $stock): RedirectResponse
    {
        $type = MovementType::from($request->validated('type'));
        $quantity = $request->integer('quantity');

        $movement = $this->once($request, StockMovement::class, 'quantity',
            fn (): StockMovement => $stock->record($product, $request->user(), $type, $quantity, $request->validated('reason')),
            fn (StockMovement $movement): bool => $movement->product_id === $product->id
                && $movement->type === $type
                && $quantity === ($type === MovementType::Adjust ? $movement->stock_after : abs($movement->quantity_change)),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$product->name}: {$movement->stock_after} in stock",
            'action' => ['label' => 'Undo', 'method' => 'patch', 'url' => route('movements.undo', $movement, absolute: false)],
        ]);

        return back();
    }

    public function undo(Request $request, StockMovement $movement, StockService $stock): RedirectResponse
    {
        abort_unless($request->user()->isAdmin() || $movement->user_id === $request->user()->id, 403);

        $stock->undo($movement);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Change undone']);

        return back();
    }
}
