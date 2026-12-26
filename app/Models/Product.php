<?php

namespace App\Models;

use App\Models\Concerns\BelongsToStore;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Stock is not fillable on purpose: only StockService may change it.
 * Cost is hidden so it never reaches a staff member's browser.
 *
 * @property int $id
 * @property string $name
 * @property string $sku
 * @property string $cost
 * @property string $price
 * @property int $stock
 * @property int $reorder_level
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'sku', 'cost', 'price', 'reorder_level', 'is_active'])]
#[Hidden(['cost', 'request_code'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use BelongsToStore, HasFactory;

    /**
     * @return HasMany<StockMovement, $this>
     */
    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    /**
     * @param  Builder<Product>  $query
     */
    #[Scope]
    protected function active(Builder $query): void
    {
        $query->where('is_active', true);
    }

    /**
     * Low or out of stock, so it belongs on the next shopping trip.
     *
     * @param  Builder<Product>  $query
     */
    #[Scope]
    protected function needsRestock(Builder $query): void
    {
        $query->whereColumn('stock', '<=', 'reorder_level');
    }

    /**
     * @param  Builder<Product>  $query
     */
    #[Scope]
    protected function matching(Builder $query, string $search): void
    {
        $query->where(fn (Builder $query) => $query
            ->whereLike('name', "%{$search}%")
            ->orWhereLike('sku', "%{$search}%"));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'cost' => 'decimal:2',
            'price' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
