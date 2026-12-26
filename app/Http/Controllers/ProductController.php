<?php

namespace App\Http\Controllers;

use App\Enums\MovementType;
use App\Http\Requests\ProductRequest;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\StockService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $show = $request->string('show')->toString();
        $sort = $request->string('sort')->toString();
        $sort = in_array($sort, ['name', 'sku', 'price', 'reorder_level', 'stock'], true)
            ? $sort
            : ($show === 'restock' ? 'stock' : 'name');
        $direction = $request->string('direction')->toString() === 'desc' ? 'desc' : 'asc';

        return Inertia::render('products/index', [
            'filters' => ['search' => $search, 'show' => $show, 'sort' => $sort, 'direction' => $direction],
            'products' => Inertia::scroll(function () use ($request, $search, $show, $sort, $direction) {
                $products = Product::query()
                    ->where('is_active', $show !== 'archived')
                    ->when($show === 'restock', fn (Builder $query) => $query->needsRestock())
                    ->when($search !== '', fn (Builder $query) => $query->matching($search))
                    ->orderBy($sort, $direction)
                    ->orderBy('name')
                    ->orderBy('id')
                    // A whole small store on one page, so a change never sends the list back to the top.
                    ->paginate(100)
                    ->withQueryString();

                // The edit form opens from this list and needs the cost.
                if ($request->user()->isAdmin()) {
                    $products->getCollection()->makeVisible('cost');
                }

                return $products;
            }),
        ]);
    }

    /**
     * The matches in the quick search box.
     */
    public function search(Request $request): JsonResponse
    {
        $search = $request->string('q')->trim()->toString();

        return response()->json($search === '' ? [] : Product::query()
            ->active()
            ->matching($search)
            ->orderBy('name')
            ->limit(6)
            ->get(['id', 'name', 'sku', 'price', 'stock', 'reorder_level']));
    }

    public function store(ProductRequest $request, StockService $stock): RedirectResponse
    {
        $product = $this->once($request, Product::class, 'name', function () use ($request, $stock): Product {
            $product = Product::create($request->safe()->except('opening_stock'));

            if ($quantity = $request->integer('opening_stock')) {
                $stock->record($product, $request->user(), MovementType::In, $quantity, StockMovement::OPENING);
            }

            return $product;
        }, fn (Product $product): bool => $product->name === $request->validated('name'));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$product->name} added",
            'action' => ['label' => 'View', 'method' => 'get', 'url' => route('products.show', $product, absolute: false)],
        ]);

        return back();
    }

    public function show(Request $request, Product $product): Response
    {
        return Inertia::render('products/show', [
            'product' => $request->user()->isAdmin() ? $product->makeVisible('cost') : $product,
            'movements' => Inertia::scroll(fn () => $product->movements()
                ->with('user:id,name')
                ->latest('id')
                ->paginate(20)),
        ]);
    }

    public function update(ProductRequest $request, Product $product): RedirectResponse
    {
        $product->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Product saved')]);

        return back();
    }

    /**
     * Archive the product. It is never deleted, because the history still needs it.
     */
    public function destroy(Product $product): RedirectResponse
    {
        $product->update(['is_active' => false]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$product->name} archived",
            'action' => ['label' => 'Undo', 'method' => 'patch', 'url' => route('products.restore', $product, absolute: false)],
        ]);

        return back();
    }

    public function restore(Product $product): RedirectResponse
    {
        $product->update(['is_active' => true]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Product restored')]);

        return back();
    }
}
