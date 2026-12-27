<?php

namespace App\Models;

use App\Enums\LaundryUnit;
use App\Models\Concerns\BelongsToStore;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * One line of the price list of a laundry shop.
 *
 * @property int $id
 * @property string $name
 * @property LaundryUnit $unit
 * @property string $price For one kilo, load or piece.
 * @property string $minimum The kilos they pay for when they bring less.
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'unit', 'price', 'minimum'])]
class LaundryPrice extends Model
{
    use BelongsToStore;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'unit' => LaundryUnit::class,
            'price' => 'decimal:2',
            'minimum' => 'decimal:2',
        ];
    }
}
