<?php

namespace App\Models;

use App\Enums\LaundryStatus;
use App\Models\Concerns\BelongsToStore;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Someone who may buy now and pay later.
 *
 * @property int $id
 * @property string $name
 * @property string|null $mobile
 * @property string $opening_balance
 * @property-read string $balance What they owe now. Only there after withBalance().
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'mobile', 'opening_balance'])]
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
     * @return HasMany<LaundryOrder, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(LaundryOrder::class);
    }

    /**
     * Spaces and dashes are only there for people.
     *
     * @return Attribute<string|null, string|null>
     */
    protected function mobile(): Attribute
    {
        return Attribute::set(fn (?string $mobile): ?string => $mobile === null ? null : preg_replace('/[^\d+]/', '', $mobile));
    }

    /**
     * Always worked out from the sales, orders and payments, so it can not drift away from them.
     * Laundry only becomes utang when it is handed over. Until then its payments do not count here either.
     *
     * @param  Builder<Customer>  $query
     */
    #[Scope]
    protected function withBalance(Builder $query): void
    {
        $query->select('customers.*')->selectRaw(
            'opening_balance
            + coalesce((select sum(total) from sales where sales.customer_id = customers.id and cancelled_at is null), 0)
            + coalesce((select sum(total) from laundry_orders where laundry_orders.customer_id = customers.id and status = ?), 0)
            - coalesce((
                select sum(amount) from payments left join laundry_orders on laundry_orders.id = laundry_order_id
                where payments.customer_id = customers.id and undone_at is null and (laundry_order_id is null or status = ?)
            ), 0)
            as balance',
            [LaundryStatus::Claimed->value, LaundryStatus::Claimed->value],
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
