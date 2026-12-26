<?php

namespace App\Models;

use App\Enums\MovementType;
use App\Models\Concerns\BelongsToStore;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $product_id
 * @property int $user_id
 * @property int|null $sale_id
 * @property MovementType $type
 * @property int $quantity_change
 * @property int $stock_after
 * @property string|null $reason
 * @property CarbonImmutable|null $undone_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['user_id', 'type', 'quantity_change', 'stock_after', 'reason'])]
class StockMovement extends Model
{
    use BelongsToStore;

    /** The reason saved with the stock a product starts with. */
    public const string OPENING = 'Opening stock';

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /**
     * @return BelongsTo<Sale, $this>
     */
    public function sale(): BelongsTo
    {
        return $this->belongsTo(Sale::class);
    }

    /**
     * Goods that really came in or went out. Shelf counts, opening stock, undone changes and cancelled sales are not trade.
     *
     * @param  Builder<StockMovement>  $query
     */
    #[Scope]
    protected function trade(Builder $query): void
    {
        $query->whereNull('undone_at')
            ->whereDoesntHave('sale', fn (Builder $query) => $query->whereNotNull('cancelled_at'))
            ->whereIn('type', [MovementType::In, MovementType::Out])
            ->where(fn (Builder $query) => $query->whereNull('reason')->orWhere('reason', '!=', self::OPENING));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => MovementType::class,
            'undone_at' => 'datetime',
        ];
    }
}
