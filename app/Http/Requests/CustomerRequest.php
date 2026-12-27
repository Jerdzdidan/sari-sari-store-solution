<?php

namespace App\Http\Requests;

use App\Models\Customer;
use App\Rules\MobileNumber;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CustomerRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        // A blank box means they owe nothing yet.
        $this->merge(['opening_balance' => $this->input('opening_balance') ?? 0]);
    }

    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        return [
            'name' => [
                'required', 'string', 'max:255',
                Rule::unique(Customer::class)
                    ->where('store_id', $this->user()?->store_id)
                    ->ignore($this->route('customer')),
            ],
            'mobile' => ['nullable', new MobileNumber],
            'opening_balance' => ['decimal:0,2', 'min:0', 'max:99999999.99'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.unique' => 'This name is already on the list. Add something to tell them apart.',
        ];
    }
}
