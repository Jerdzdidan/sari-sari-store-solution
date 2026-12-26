<?php

namespace App\Models\Concerns;

use App\Models\Store;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;

/**
 * Keeps stores apart: someone who is logged in only ever finds and adds records of their own store.
 * The owner has no store, so they find nothing here and go through the relations of Store instead.
 *
 * @phpstan-require-extends Model
 *
 * @property int $store_id
 */
trait BelongsToStore
{
    protected static function bootBelongsToStore(): void
    {
        static::addGlobalScope('store', function (Builder $query): void {
            if (Auth::check()) {
                $query->where($query->qualifyColumn('store_id'), Auth::user()->store_id);
            }
        });

        static::creating(function (self $model): void {
            $model->store_id ??= Auth::user()?->store_id;
        });
    }

    /**
     * @return BelongsTo<Store, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }
}
