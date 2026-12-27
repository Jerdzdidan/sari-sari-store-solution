<?php

namespace App\Http\Requests;

use App\Enums\PaidWith;
use App\Http\Requests\Concerns\ChoosesCustomer;
use App\Models\LaundryOrder;
use App\Rules\MobileNumber;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LaundryOrderRequest extends FormRequest
{
    use ChoosesCustomer;

    /**
     * LaundryService checks the prices, because they can change until the moment of the order.
     *
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        return [
            ...$this->customerRules(LaundryOrder::class),
            'mobile' => ['nullable', new MobileNumber],
            'items' => ['required', 'array', 'list', 'max:50'],
            'items.*.price_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'decimal:0,2', 'min:0.01', 'max:1000'],
            'total' => ['required', 'decimal:0,2', 'max:99999999.99'],
            'bags' => ['required', 'integer', 'min:1', 'max:99'],
            'note' => ['nullable', 'string', 'max:255'],
            // Earlier today is fine, for an order that was first written on paper.
            'due_at' => ['required', 'date_format:Y-m-d H:i', 'after_or_equal:today'],
            // Without an amount they pay later.
            'amount' => ['nullable', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            'paid_with' => ['nullable', 'required_with:amount', Rule::enum(PaidWith::class)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'items.required' => 'Fill in at least one service.',
            'customer_id.required_without' => 'Fill in whose laundry this is.',
            'customer_name.unique' => 'This name is already on the list. Choose it, or add something to tell them apart.',
            'due_at.after_or_equal' => 'Choose today or a later day.',
        ];
    }
}
