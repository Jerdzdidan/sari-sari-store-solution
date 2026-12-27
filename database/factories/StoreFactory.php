<?php

namespace Database\Factories;

use App\Enums\StoreType;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Store>
 */
class StoreFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => 'Tindahan ni '.fake()->firstName(),
        ];
    }

    public function laundry(): static
    {
        return $this->state(['type' => StoreType::Laundry]);
    }
}
