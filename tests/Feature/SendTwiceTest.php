<?php

use App\Models\Customer;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\StorePayment;
use App\Models\User;

/** Where a form goes, what it sends, and a change that makes it a different form. */
dataset('forms', [
    'a sale to a new customer' => [
        fn () => route('sales.store'),
        fn () => ['items' => [['product_id' => Product::sole()->id, 'quantity' => 2]], 'total' => 20, 'is_utang' => true, 'customer_name' => 'Rosa'],
        ['is_utang' => false], 'items', Sale::class,
    ],
    'a payment' => [
        fn () => route('customers.payments.store', Customer::sole()),
        fn () => ['amount' => '30'], ['amount' => '40'], 'amount', Payment::class,
    ],
    'stock in' => [
        fn () => route('products.movements.store', Product::sole()),
        fn () => ['type' => 'in', 'quantity' => 5], ['quantity' => 6], 'quantity', StockMovement::class,
    ],
    'a count' => [
        fn () => route('products.movements.store', Product::sole()),
        fn () => ['type' => 'adjust', 'quantity' => 0], ['type' => 'in', 'quantity' => 10], 'quantity', StockMovement::class,
    ],
]);

test('a form that is sent again is saved once', function (Closure $url, Closure $input, array $change, string $field, string $model) {
    $this->actingAs(User::factory()->create());
    Product::factory()->create(['price' => 10, 'stock' => 10]);
    Customer::create(['name' => 'Ben', 'opening_balance' => 100]);
    $url = $url();
    $input = [...$input(), 'request_code' => 'abc123'];

    $this->post($url, $input)->assertSessionHasNoErrors();
    $this->post($url, $input)->assertSessionHasNoErrors();
    expect($model::count())->toBe(1);

    $this->post($url, [...$input, ...$change])->assertSessionHasErrors($field);
    expect($model::count())->toBe(1);
})->with('forms');

test('the same form can be saved again with a new code or without one', function () {
    $this->actingAs(User::factory()->create());
    $customer = Customer::create(['name' => 'Ben', 'opening_balance' => 100]);

    foreach (['abc123', 'def456', null, null] as $code) {
        $this->post(route('customers.payments.store', $customer), ['amount' => '10', 'request_code' => $code])->assertSessionHasNoErrors();
    }

    expect(Payment::count())->toBe(4);
});

test('a new product that is sent again is added once', function () {
    $this->actingAs(User::factory()->admin()->create());
    $input = ['name' => 'Itlog', 'cost' => 7, 'price' => 9, 'reorder_level' => 10, 'opening_stock' => 30, 'request_code' => 'abc123'];

    $this->post(route('products.store'), $input)->assertSessionHasNoErrors();
    $this->post(route('products.store'), $input)->assertSessionHasNoErrors();

    expect(Product::sole()->stock)->toBe(30);
});

test('a store fee that is sent again moves the due date once', function () {
    $this->actingAs(User::factory()->owner()->create());
    $store = Store::factory()->create(['monthly_fee' => 200, 'due_on' => '2026-12-31']);
    $input = ['amount' => '200', 'months' => 1, 'request_code' => 'abc123'];

    $this->post(route('stores.payments.store', $store), $input)->assertSessionHasNoErrors();
    $this->post(route('stores.payments.store', $store), $input)->assertSessionHasNoErrors();

    expect(StorePayment::count())->toBe(1)
        ->and($store->fresh()->due_on->toDateString())->toBe('2027-01-31');
});
