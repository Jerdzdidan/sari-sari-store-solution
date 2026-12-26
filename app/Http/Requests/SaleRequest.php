<?php

namespace App\Http\Requests;

use App\Models\Customer;
use App\Models\Sale;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaleRequest extends FormRequest
{
    /**
     * SaleService checks the products, because their stock and price can change until the moment of the sale.
     *
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        $ofThisStore = fn ($query) => $query->where('store_id', $this->user()?->store_id);

        $onlyForUtang = Rule::excludeIf(! $this->boolean('is_utang'));

        // The first try already added the new customer, so their name is not taken by someone else.
        $isSentAgain = $this->filled('request_code')
            && Sale::query()->where('request_code', $this->input('request_code'))->exists();

        return [
            'items' => ['required', 'array', 'list', 'max:100'],
            'items.*.product_id' => ['required', 'integer', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:1000'],
            'total' => ['required', 'decimal:0,2', 'max:99999999.99'],
            // Said out loud, so utang without a customer is an error and never a cash sale.
            'is_utang' => ['required', 'boolean'],
            'customer_id' => [
                $onlyForUtang, 'nullable', 'required_without:customer_name', 'integer',
                Rule::exists(Customer::class, 'id')->where($ofThisStore),
            ],
            // Someone who is not on the list yet.
            'customer_name' => [
                $onlyForUtang, 'nullable', 'prohibits:customer_id', 'string', 'max:255',
                ...($isSentAgain ? [] : [Rule::unique(Customer::class, 'name')->where($ofThisStore)]),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'items.required' => 'Add at least one product.',
            'customer_id.required_without' => 'Choose who will pay later.',
            'customer_name.unique' => 'This name is already on the list.',
        ];
    }
}
