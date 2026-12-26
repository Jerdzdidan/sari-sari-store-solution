<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/** A sari-sari store, and for a new one the account of its first admin. */
class StoreRequest extends FormRequest
{
    /**
     * Fortify logs in with a lowercase username, so save it that way too.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(['username' => Str::lower($this->string('username')->toString())]);
    }

    /**
     * @return array<string, array<mixed>|ValidationRule|string>
     */
    public function rules(): array
    {
        $isNew = Rule::excludeIf($this->route('store') !== null);

        return [
            'name' => ['required', 'string', 'max:255'],
            'admin_name' => [$isNew, 'required', 'string', 'max:255'],
            'username' => [$isNew, 'required', 'string', 'alpha_dash:ascii', 'max:50', Rule::unique(User::class)],
            'password' => [$isNew, 'required', 'string', Password::default()],
        ];
    }
}
