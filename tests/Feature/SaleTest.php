<?php

use App\Models\Customer;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use App\Services\SaleService;
use Inertia\Testing\AssertableInertia as Assert;

function saleInput(array $quantities, float $total, array $changes = []): array
{
    return [
        'items' => collect($quantities)->map(fn ($quantity, $id) => ['product_id' => $id, 'quantity' => $quantity])->values()->all(),
        'total' => $total,
        'is_utang' => false,
        ...$changes,
    ];
}

test('a cash sale saves its prices and takes the goods off the shelf', function () {
    $staff = User::factory()->create();
    $coffee = Product::factory()->create(['price' => 10.10, 'cost' => 8, 'stock' => 10]);
    $egg = Product::factory()->create(['price' => 9.20, 'cost' => 7.50, 'stock' => 3]);

    $response = $this->actingAs($staff)->post(route('sales.store'), saleInput([$coffee->id => 2, $egg->id => 3], 47.80));

    $response->assertRedirect()->assertSessionHasNoErrors();
    $coffee->update(['price' => 99, 'cost' => 98]);
    $sale = Sale::sole();
    expect($sale)->total->toBe('47.80')->customer_id->toBeNull()->user_id->toBe($staff->id)
        ->and($sale->items[0])->quantity->toBe(2)->price->toBe('10.10')->cost->toBe('8.00')
        ->and($coffee->fresh()->stock)->toBe(8)
        ->and($egg->fresh()->stock)->toBe(0);
    $this->assertDatabaseHas('stock_movements', ['sale_id' => $sale->id, 'product_id' => $egg->id, 'quantity_change' => -3, 'reason' => 'Sold']);
});

test('a sale that can not be right saves nothing', function (array $changes, string $field) {
    $product = Product::factory()->create(['price' => 10, 'stock' => 5]);
    $archived = Product::factory()->archived()->create(['price' => 10]);
    $other = Product::factory()->create(['price' => 10, 'stock' => 5]);
    $changes = array_map(fn ($change) => $change instanceof Closure ? $change($product, $archived, $other) : $change, $changes);

    $response = $this->actingAs(User::factory()->create())
        ->post(route('sales.store'), saleInput([$product->id => 2], 20, $changes));

    $response->assertSessionHasErrors($field);
    expect($product->fresh()->stock)->toBe(5)->and($other->fresh()->stock)->toBe(5);
    foreach (['sales', 'sale_items', 'stock_movements', 'customers'] as $table) {
        $this->assertDatabaseEmpty($table);
    }
})->with([
    'nothing in it' => [['items' => []], 'items'],
    'more than there is' => [['total' => 70, 'items' => fn ($product, $archived, $other) => [
        ['product_id' => $other->id, 'quantity' => 1], ['product_id' => $product->id, 'quantity' => 6],
    ]], 'items'],
    'an archived product' => [['total' => 10, 'items' => fn ($product, $archived) => [['product_id' => $archived->id, 'quantity' => 1]]], 'items'],
    'the same product twice' => [['items' => fn ($product) => array_fill(0, 2, ['product_id' => $product->id, 'quantity' => 1])], 'items.0.product_id'],
    'a negative quantity' => [['items' => fn ($product) => [['product_id' => $product->id, 'quantity' => -1]]], 'items.0.quantity'],
    'a price that changed' => [['total' => 19], 'items'],
    'utang of nobody' => [['is_utang' => true], 'customer_id'],
    'utang of nobody, from a plain form' => [['is_utang' => '1'], 'customer_id'],
    'an unknown customer' => [['is_utang' => true, 'customer_id' => 999], 'customer_id'],
    'a new customer, but too many pieces' => [['is_utang' => true, 'customer_name' => 'Rosa', 'total' => 60, 'items' => fn ($product) => [['product_id' => $product->id, 'quantity' => 6]]], 'items'],
]);

test('a sale can be utang of someone on the list or someone new', function (bool $isNew) {
    $user = User::factory()->create();
    $product = Product::factory()->create(['price' => 10]);
    $this->actingAs($user);
    $who = $isNew ? ['customer_name' => 'Rosa'] : ['customer_id' => Customer::create(['name' => 'Rosa'])->id];

    $this->post(route('sales.store'), saleInput([$product->id => 2], 20, ['is_utang' => true, ...$who]))->assertSessionHasNoErrors();

    expect(Customer::query()->withBalance()->sole())->name->toBe('Rosa')->balance->toBe('20.00')
        ->and(Sale::sole()->customer->name)->toBe('Rosa');
})->with(['on the list' => false, 'new' => true]);

test('cancelling a sale puts the goods back and takes it out of the totals', function () {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['price' => 10, 'stock' => 10]);
    $sale = app(SaleService::class)->record($staff, [$product->id => 4]);
    $later = app(SaleService::class)->record($staff, [$product->id => 1]);
    $this->actingAs($staff);

    $this->patch(route('sales.cancel', $sale))->assertSessionHasNoErrors();
    $this->patch(route('sales.cancel', $sale))->assertSessionHasErrors('sale');

    expect($product->fresh()->stock)->toBe(9)
        ->and($sale->fresh()->cancelled_at)->not->toBeNull()
        ->and($later->fresh()->cancelled_at)->toBeNull();
    $this->get(route('sales.index'))->assertInertia(fn (Assert $page) => $page
        ->has('sales.data', 2)
        ->where('totals.count', 1)
        ->where('totals.sales', 10));
    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('soldToday', 10)
        ->where('salesToday', 1)
        ->where('flow.6', ['date' => today()->toDateString(), 'in' => 0, 'out' => 1])
        ->where('fastMovers.0.total', 1));
});

test('a sale can be cancelled after its product was archived', function () {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['stock' => 10]);
    $sale = app(SaleService::class)->record($staff, [$product->id => 4]);
    $product->update(['is_active' => false]);

    $this->actingAs($staff)->patch(route('sales.cancel', $sale))->assertSessionHasNoErrors();

    expect($product->fresh()->stock)->toBe(10)
        ->and($sale->fresh()->cancelled_at)->not->toBeNull();
});

test('cash that is given back later counts on the day it is given back', function () {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['price' => 100, 'stock' => 10]);
    $sales = app(SaleService::class);
    $this->actingAs($staff);
    $customer = Customer::create(['name' => 'Rosa', 'opening_balance' => 500]);
    $cash = function (string $date): array {
        $props = $this->get(route('sales.index', ['date' => $date]))->assertOk()->inertiaProps('totals');

        return [(float) $props['cash'], (float) $props['givenBack']];
    };
    $this->travelTo('2026-12-25 10:00');
    $sale = $sales->record($staff, [$product->id => 1]);
    $utang = $sales->record($staff, [$product->id => 1], $customer);
    $payment = $sales->pay($customer, $staff, '30');
    $sales->cancel($sales->record($staff, [$product->id => 2]), $staff);

    $this->travelTo('2026-12-26 10:00');
    $sales->record($staff, [$product->id => 3]);
    $this->patch(route('sales.cancel', $sale))->assertSessionHasNoErrors();
    $this->patch(route('sales.cancel', $utang))->assertSessionHasNoErrors();
    $this->patch(route('payments.undo', $payment))->assertSessionHasNoErrors();

    expect($cash('2026-12-25'))->toBe([130.0, 0.0])
        ->and($cash('2026-12-26'))->toBe([170.0, 130.0])
        ->and($cash('2026-12-27'))->toBe([0.0, 0.0]);
});

test('only the seller or an admin can cancel a sale', function () {
    $product = Product::factory()->create();
    $sale = app(SaleService::class)->record(User::factory()->create(), [$product->id => 1]);

    $this->actingAs(User::factory()->create())->patch(route('sales.cancel', $sale))->assertForbidden();
    expect($sale->fresh()->cancelled_at)->toBeNull();

    $this->actingAs(User::factory()->admin()->create())->patch(route('sales.cancel', $sale))->assertSessionHasNoErrors();
    expect($sale->fresh()->cancelled_at)->not->toBeNull();
});

test('the stock change of a sale can not be undone without the sale', function () {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['stock' => 10]);
    app(SaleService::class)->record($staff, [$product->id => 4]);

    $this->actingAs($staff)->patch(route('movements.undo', $product->movements()->sole()))->assertSessionHasErrors('undo');

    expect($product->fresh()->stock)->toBe(6);
});

test('the day adds up its sales, utang, payments and profit', function () {
    $admin = User::factory()->admin()->create();
    $product = Product::factory()->create(['price' => 12.50, 'cost' => 10, 'stock' => 100]);
    $sales = app(SaleService::class);
    $this->actingAs($admin);
    $customer = Customer::create(['name' => 'Rosa', 'opening_balance' => 100]);
    $this->travelTo(today()->subDay()->endOfDay());
    $sales->record($admin, [$product->id => 8]);
    $this->travelTo(now()->addSecond());
    $sales->record($admin, [$product->id => 4]);
    $sales->record($admin, [$product->id => 2], $customer);
    $sales->pay($customer, $admin, '30');
    $yesterday = today()->subDay()->toDateString();

    $this->get(route('sales.index'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('sales/index')
        ->has('sales.data', 2)
        ->where('totals', fn ($totals) => $totals->all() == [
            'count' => 2, 'sales' => 75, 'utang' => 25, 'paid' => 30, 'cash' => 80, 'givenBack' => 0, 'profit' => 15,
        ]));
    $this->get(route('sales.index', ['date' => $yesterday]))->assertInertia(fn (Assert $page) => $page
        ->where('date', $yesterday)
        ->where('totals.sales', 100)
        ->where('totals.paid', 0));
    $this->get(route('sales.index', ['date' => 'kahapon']))->assertSessionHasErrors('date');
});

test('staff do not see profit or cost', function () {
    $staff = User::factory()->create();
    app(SaleService::class)->record($staff, [Product::factory()->create()->id => 1]);
    $this->actingAs($staff);

    $this->get(route('sales.index'))->assertInertia(fn (Assert $page) => $page
        ->where('totals.profit', null)
        ->has('sales.data.0.items.0.price')
        ->missing('sales.data.0.items.0.cost'));
    $this->get(route('sales.create'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('sales/create')
        ->has('products', 1)
        ->missing('products.0.cost'));
});
