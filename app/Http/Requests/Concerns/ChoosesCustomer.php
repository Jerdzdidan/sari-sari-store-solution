<?php

namespace App\Http\Requests\Concerns;

use App\Models\Customer;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Validation\Rule;

/** Someone on the list of this store, or the name of someone who is not on it yet. */
trait ChoosesCustomer
{
    /**
     * @param  class-string<Model>  $saves  What this form saves, to know when it is sent again.
     * @return array{customer_id: list<mixed>, customer_name: list<mixed>}
     */
    protected function customerRules(string $saves): array
    {
        $ofThisStore = fn ($query) => $query->where('store_id', $this->user()?->store_id);

        // The first try already added the new customer, so their name is not taken by someone else.
        $isSentAgain = $this->filled('request_code')
            && $saves::query()->where('request_code', $this->input('request_code'))->exists();

        return [
            'customer_id' => [
                'nullable', 'required_without:customer_name', 'integer',
                Rule::exists(Customer::class, 'id')->where($ofThisStore),
            ],
            'customer_name' => [
                'nullable', 'prohibits:customer_id', 'string', 'max:255',
                ...($isSentAgain ? [] : [Rule::unique(Customer::class, 'name')->where($ofThisStore)]),
            ],
        ];
    }
}
