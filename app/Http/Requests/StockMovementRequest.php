<?php

namespace App\Http\Requests;

use App\Enums\MovementType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StockMovementRequest extends FormRequest
{
    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        // An adjustment is the counted stock, and an empty shelf is a valid count.
        $minimum = $this->input('type') === MovementType::Adjust->value ? 0 : 1;

        return [
            'type' => ['required', Rule::enum(MovementType::class)],
            'quantity' => ['required', 'integer', "min:{$minimum}", 'max:100000'],
            'reason' => ['nullable', 'string', 'max:255'],
        ];
    }
}
