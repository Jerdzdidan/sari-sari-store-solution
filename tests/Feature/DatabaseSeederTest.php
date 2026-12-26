<?php

use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('a live shop is seeded with one admin and no known password', function () {
    app()->detectEnvironment(fn () => 'production');

    $this->artisan('db:seed', ['--force' => true])->assertSuccessful();

    $admin = User::sole();
    expect($admin->isAdmin())->toBeTrue()
        ->and(Hash::check('password', $admin->password))->toBeFalse();
    $this->assertDatabaseEmpty('products');
});

test('the demo shop is seeded with stock that matches its history', function () {
    $this->artisan('db:seed')->assertSuccessful();

    $products = Product::query()->withSum('movements', 'quantity_change')->get();
    expect($products)->not->toBeEmpty()
        ->each(fn ($product) => $product->stock->toBe((int) $product->value->movements_sum_quantity_change));
});
