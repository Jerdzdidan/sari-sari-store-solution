<?php

namespace App\Http\Requests;

use App\Enums\StoreType;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/** A store or shop, and for a new one the account of its first admin. */
class StoreRequest extends FormRequest
{
    /**
     * Fortify logs in with a lowercase username, so save it that way too.
     * Without a fee there is nothing due, so an emptied fee also clears the date.
     */
    protected function prepareForValidation(): void
    {
        $this->merge([
            'username' => Str::lower($this->string('username')->toString()),
            'monthly_fee' => $this->input('monthly_fee'),
            'due_on' => $this->filled('monthly_fee') ? $this->input('due_on') : null,
        ]);
    }

    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        $isNew = Rule::excludeIf($this->route('store') !== null);

        return [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['sometimes', 'required', Rule::enum(StoreType::class)],
            'monthly_fee' => ['nullable', 'decimal:0,2', 'min:0.01', 'max:99999999.99'],
            'due_on' => ['nullable', 'required_with:monthly_fee', 'date_format:Y-m-d'],
            'admin_name' => [$isNew, 'required', 'string', 'max:255'],
            'username' => [$isNew, 'required', 'string', 'alpha_dash:ascii', 'max:50', Rule::unique(User::class)],
            'password' => [$isNew, 'required', 'string', Password::default()],
        ];
    }
}
