<?php

namespace App\Models;

use App\Enums\LaundryUnit;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * Has no store of its own, so always reach it through an order.
 * A copy of the price list on that day, so a new price does not change an old order.
 *
 * @property int $id
 * @property int $laundry_order_id
 * @property string $name
 * @property LaundryUnit $unit
 * @property string $quantity
 * @property string $price
 * @property string $amount More than the quantity times the price when there is a minimum.
 */
#[Fillable(['name', 'unit', 'quantity', 'price', 'amount'])]
class LaundryOrderItem extends Model
{
    public $timestamps = false;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'unit' => LaundryUnit::class,
            'quantity' => 'decimal:2',
            'price' => 'decimal:2',
            'amount' => 'decimal:2',
        ];
    }
}
