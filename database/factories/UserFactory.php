<?php

namespace Database\Factories;

use App\Enums\Role;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            // The store that is already there, so users and products made apart still belong together.
            'store_id' => fn () => Store::query()->first() ?? Store::factory(),
            'name' => fake()->name(),
            'username' => fake()->unique()->numerify('user####'),
            'role' => Role::Staff,
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
        ];
    }

    public function owner(): static
    {
        return $this->state(['role' => Role::Owner, 'store_id' => null]);
    }

    public function admin(): static
    {
        return $this->state(['role' => Role::Admin]);
    }
}
