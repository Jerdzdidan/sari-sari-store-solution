<?php

namespace App\Http\Requests;

use App\Enums\PaidWith;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PaymentRequest extends FormRequest
{
    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        return [
            'amount' => ['required', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            // Without it, it is cash.
            'paid_with' => ['nullable', Rule::enum(PaidWith::class)],
        ];
    }
}
