<?php

namespace App\Http\Requests;

use App\Models\Product;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProductRequest extends FormRequest
{
    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        $product = $this->route('product');

        return [
            'name' => ['required', 'string', 'max:255'],
            'sku' => ['nullable', 'string', 'max:50', Rule::unique(Product::class)->where('store_id', $this->user()?->store_id)->ignore($product)],
            'cost' => ['required', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'price' => ['required', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'reorder_level' => ['required', 'integer', 'min:0', 'max:100000'],
            // Only for a new product. After that, stock changes through a stock movement.
            'opening_stock' => [Rule::excludeIf($product !== null), 'nullable', 'integer', 'min:0', 'max:100000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'sku.unique' => 'Another product already uses this SKU.',
        ];
    }
}
