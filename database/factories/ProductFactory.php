<?php

namespace Database\Factories;

use App\Models\Product;
use App\Models\Store;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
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
            'name' => fake()->words(3, true),
            'sku' => fake()->unique()->numerify('SKU-#####'),
            'cost' => 10,
            'price' => 12.50,
            'stock' => 10,
            'reorder_level' => 5,
            'is_active' => true,
        ];
    }

    public function archived(): static
    {
        return $this->state(['is_active' => false]);
    }
}
