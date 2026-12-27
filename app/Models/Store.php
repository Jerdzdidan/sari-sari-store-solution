<?php

namespace App\Models;

use App\Enums\StoreType;
use Carbon\CarbonImmutable;
use Database\Factories\StoreFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * One store or shop that uses the app. The owner of the system reads these relations,
 * so they skip the filter that keeps everyone else inside their own store.
 *
 * @property int $id
 * @property string $name
 * @property StoreType $type
 * @property string|null $monthly_fee Without one the store is free.
 * @property CarbonImmutable|null $due_on The day the next monthly fee has to be paid.
 * @property-read bool $is_late
 * @property CarbonImmutable|null $paused_at Its accounts can not use the app since then.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'type', 'monthly_fee', 'due_on'])]
class Store extends Model
{
    /** @use HasFactory<StoreFactory> */
    use HasFactory;

    protected $attributes = ['type' => StoreType::SariSari->value];

    /**
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /**
     * @return HasMany<Product, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(Product::class)->withoutGlobalScope('store');
    }

    /**
     * @return HasMany<StockMovement, $this>
     */
    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class)->withoutGlobalScope('store');
    }

    /**
     * @return HasMany<Sale, $this>
     */
    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class)->withoutGlobalScope('store');
    }

    /**
     * @return HasMany<LaundryOrder, $this>
     */
    public function orders(): HasMany
    {
        return $this->hasMany(LaundryOrder::class)->withoutGlobalScope('store');
    }

    /**
     * What it paid the owner for the app.
     *
     * @return HasMany<StorePayment, $this>
     */
    public function payments(): HasMany
    {
        return $this->hasMany(StorePayment::class);
    }

    /**
     * On the due date itself a store is still on time. A paused one is already dealt with.
     *
     * @return Attribute<bool, never>
     */
    protected function isLate(): Attribute
    {
        return Attribute::get(fn (): bool => $this->paused_at === null
            && $this->due_on !== null
            && $this->due_on->isBefore(today()));
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => StoreType::class,
            'monthly_fee' => 'decimal:2',
            'due_on' => 'date:Y-m-d',
            'last_active_at' => 'datetime',
            'last_order_at' => 'datetime',
            'paused_at' => 'datetime',
        ];
    }
}
