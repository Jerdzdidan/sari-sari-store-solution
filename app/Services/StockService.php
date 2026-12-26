<?php

namespace App\Services;

use App\Enums\MovementType;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * The only code that may change a product's stock.
 */
class StockService
{
    /**
     * Save a movement and update the product's stock together.
     *
     * For "in" and "out", $quantity is how many units moved.
     * For "adjust", $quantity is the number counted on the shelf.
     *
     * @throws ValidationException
     */
    public function record(Product $product, User $user, MovementType $type, int $quantity, ?string $reason = null, ?Sale $sale = null): StockMovement
    {
        return DB::transaction(function () use ($product, $user, $type, $quantity, $reason, $sale): StockMovement {
            // Lock the row so two sales at the same time cannot both use the old count.
            $locked = Product::query()->lockForUpdate()->findOrFail($product->id);

            // A sale of a product that was archived later can still be cancelled.
            if (! $locked->is_active && $sale === null) {
                throw ValidationException::withMessages([
                    'quantity' => 'This product is archived. Restore it before changing its stock.',
                ]);
            }

            $stockAfter = match ($type) {
                MovementType::In => $locked->stock + $quantity,
                MovementType::Out => $locked->stock - $quantity,
                MovementType::Adjust => $quantity,
            };

            if ($stockAfter < 0) {
                throw ValidationException::withMessages([
                    'quantity' => "You only have {$locked->stock} in stock.",
                ]);
            }

            $movement = $locked->movements()->make([
                'user_id' => $user->id,
                'type' => $type,
                'quantity_change' => $stockAfter - $locked->stock,
                'stock_after' => $stockAfter,
                'reason' => $reason,
            ]);
            $movement->store_id = $locked->store_id;
            $movement->sale_id = $sale?->id;
            $movement->save();

            $locked->stock = $stockAfter;
            $locked->save();

            return $movement;
        }, attempts: 3);
    }

    /**
     * Take back a product's newest movement. The row stays in the history, marked as undone.
     *
     * @throws ValidationException
     */
    public function undo(StockMovement $movement): void
    {
        DB::transaction(function () use ($movement): void {
            $locked = Product::query()->lockForUpdate()->findOrFail($movement->product_id);
            $newest = $locked->movements()->whereNull('undone_at')->latest('id')->first();

            // Later movements were saved on top of this one, so taking it back would break their counts.
            if ($newest === null || ! $newest->is($movement)) {
                throw ValidationException::withMessages([
                    'undo' => 'The stock has changed since then, so this can no longer be undone.',
                ]);
            }

            // The sale would keep its money while the goods are back on the shelf.
            if ($newest->sale_id !== null) {
                throw ValidationException::withMessages([
                    'undo' => 'This came from a sale. Cancel the sale instead.',
                ]);
            }

            $newest->undone_at = now();
            $newest->save();

            $locked->stock -= $newest->quantity_change;
            $locked->save();
        }, attempts: 3);
    }
}
