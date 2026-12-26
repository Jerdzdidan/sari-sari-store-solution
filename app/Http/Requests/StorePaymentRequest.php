<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StorePaymentRequest extends FormRequest
{
    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        return [
            'months' => ['required', 'integer', 'min:1', 'max:12'],
            // Not checked against the fee, because the owner may give a discount.
            'amount' => ['required', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
        ];
    }
}
