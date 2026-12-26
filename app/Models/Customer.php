<?php

namespace App\Models;

use App\Models\Concerns\BelongsToStore;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Someone who may buy now and pay later.
 *
 * @property int $id
 * @property string $name
 * @property string $opening_balance
 * @property-read string $balance What they owe now. Only there after withBalance().
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'opening_balance'])]
class Customer extends Model
{
    use BelongsToStore;

    /**
     * @return HasMany<Sale, $this>
     */
    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class);
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * Always worked out from the sales and payments, so it can not drift away from them.
     *
     * @param  Builder<Customer>  $query
     */
    #[Scope]
    protected function withBalance(Builder $query): void
    {
        $query->select('customers.*')->selectRaw(
            'opening_balance
            + coalesce((select sum(total) from sales where sales.customer_id = customers.id and cancelled_at is null), 0)
            - coalesce((select sum(amount) from payments where payments.customer_id = customers.id and undone_at is null), 0)
            as balance'
        );
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'opening_balance' => 'decimal:2',
            'balance' => 'decimal:2',
        ];
    }
}
