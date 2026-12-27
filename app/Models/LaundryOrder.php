<?php

namespace App\Models;

use App\Enums\LaundryStatus;
use App\Models\Concerns\BelongsToStore;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * The laundry that a customer left at the shop.
 * Nothing is fillable on purpose: only LaundryService may save an order.
 *
 * @property int $id
 * @property int $number The claim number, which is on the stub and the bags.
 * @property int $customer_id
 * @property int $user_id Who took it in.
 * @property int $bags
 * @property string|null $note
 * @property string $total
 * @property LaundryStatus $status
 * @property CarbonImmutable $due_at When the shop said it would be ready.
 * @property CarbonImmutable|null $ready_at
 * @property CarbonImmutable|null $claimed_at
 * @property int|null $claimed_by Who handed it over.
 * @property-read string|null $paid Only there after withPaid().
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Customer $customer
 */
class LaundryOrder extends Model
{
    use BelongsToStore;

    /**
     * @return HasMany<LaundryOrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(LaundryOrderItem::class);
    }

    /**
     * @return HasMany<Payment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * @return BelongsTo<Customer, $this>
     */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function claimer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'claimed_by')->withTrashed();
    }

    /**
     * @param  Builder<LaundryOrder>  $query
     */
    #[Scope]
    protected function kept(Builder $query): void
    {
        $query->whereNot('status', LaundryStatus::Cancelled);
    }

    /**
     * Always worked out from the payments, so it can not drift away from them.
     *
     * @param  Builder<LaundryOrder>  $query
     */
    #[Scope]
    protected function withPaid(Builder $query): void
    {
        $query->withSum(['payments as paid' => fn (Builder $query) => $query->whereNull('undone_at')], 'amount');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total' => 'decimal:2',
            'paid' => 'decimal:2',
            'status' => LaundryStatus::class,
            'due_at' => 'datetime',
            'ready_at' => 'datetime',
            'claimed_at' => 'datetime',
        ];
    }
}
