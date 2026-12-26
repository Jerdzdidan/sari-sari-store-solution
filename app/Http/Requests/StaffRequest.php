<?php

namespace App\Http\Requests;

use App\Enums\Role;
use App\Models\Store;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StaffRequest extends FormRequest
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
        /** @var User|null $staff */
        $staff = $this->route('staff');

        return [
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'alpha_dash:ascii', 'max:50', Rule::unique(User::class)->ignore($staff)],
            // Nobody can change their own role, so there is always an admin left.
            'role' => [Rule::excludeIf((bool) $staff?->is($this->user())), 'required', Rule::enum(Role::class)->except(Role::Owner)],
            // Only the owner chooses a store. An admin always adds to their own.
            'store_id' => [Rule::excludeIf($staff !== null || ! $this->user()?->isOwner()), 'required', 'integer', Rule::exists(Store::class, 'id')],
            // On edit, a blank password keeps the current one.
            'password' => [Rule::excludeIf($staff !== null && $this->isNotFilled('password')), 'required', 'string', Password::default()],
        ];
    }
}
