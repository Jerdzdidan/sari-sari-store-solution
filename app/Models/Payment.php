<?php

namespace App\Models;

use App\Enums\PaidWith;
use App\Models\Concerns\BelongsToStore;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * What a customer paid on their utang, or for one laundry order.
 *
 * @property int $id
 * @property int $customer_id
 * @property int|null $laundry_order_id
 * @property int $user_id
 * @property string $amount
 * @property PaidWith $paid_with
 * @property CarbonImmutable|null $undone_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['user_id', 'amount', 'paid_with'])]
class Payment extends Model
{
    use BelongsToStore;

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<LaundryOrder, $this>
     */
    public function order(): BelongsTo
    {
        return $this->belongsTo(LaundryOrder::class, 'laundry_order_id');
    }

    /**
     * @param  Builder<Payment>  $query
     */
    #[Scope]
    protected function kept(Builder $query): void
    {
        $query->whereNull('undone_at');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'paid_with' => PaidWith::class,
            'undone_at' => 'datetime',
        ];
    }
}
