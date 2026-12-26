<?php

use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('a live system is seeded with one owner and no known password', function () {
    app()->detectEnvironment(fn () => 'production');

    $this->artisan('db:seed', ['--force' => true])->assertSuccessful();

    $owner = User::sole();
    expect($owner->isOwner())->toBeTrue()
        ->and(Hash::check('password', $owner->password))->toBeFalse();
    $this->assertDatabaseEmpty('products');
});

test('the demo shop is seeded with stock that matches its history', function () {
    $this->artisan('db:seed')->assertSuccessful();

    $products = Product::query()->withSum('movements', 'quantity_change')->get();
    expect($products)->not->toBeEmpty()
        ->each(fn ($product) => $product->stock->toBe((int) $product->value->movements_sum_quantity_change));
});
