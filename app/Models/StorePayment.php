<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * What a store paid the owner for using the app.
 *
 * @property int $id
 * @property int $store_id
 * @property string $amount
 * @property int $months
 * @property CarbonImmutable $due_before The due date of the store before this payment.
 * @property CarbonImmutable|null $undone_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['amount', 'months', 'due_before'])]
class StorePayment extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'months' => 'integer',
            'due_before' => 'date:Y-m-d',
            'undone_at' => 'datetime',
        ];
    }
}
