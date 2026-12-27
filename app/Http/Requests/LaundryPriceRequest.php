<?php

namespace App\Http\Requests;

use App\Enums\LaundryUnit;
use App\Models\LaundryPrice;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LaundryPriceRequest extends FormRequest
{
    /** Only kilos have a minimum. A blank box means there is none. */
    protected function prepareForValidation(): void
    {
        $isKilo = $this->input('unit') === LaundryUnit::Kilo->value;
        $this->merge(['minimum' => $isKilo ? $this->input('minimum') ?? 0 : 0]);
    }

    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        return [
            'name' => [
                'required', 'string', 'max:255',
                Rule::unique(LaundryPrice::class)
                    ->where('store_id', $this->user()?->store_id)
                    ->ignore($this->route('price')),
            ],
            'unit' => ['required', Rule::enum(LaundryUnit::class)],
            'price' => ['required', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'minimum' => ['decimal:0,2', 'min:0', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.unique' => 'This name is already on the price list.',
        ];
    }
}
