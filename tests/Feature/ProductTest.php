<?php

use App\Models\Product;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function productInput(array $changes = []): array
{
    return [
        'name' => 'Sardinas 155g',
        'sku' => 'CAN-02',
        'cost' => '21.75',
        'price' => '26',
        'reorder_level' => '24',
        ...$changes,
    ];
}

test('the product list can be searched and filtered', function (array $query, array $names) {
    Product::factory()->create(['name' => 'Kape', 'sku' => 'COF-01', 'stock' => 4, 'reorder_level' => 5]);
    Product::factory()->create(['name' => 'Gatas', 'sku' => 'MLK-01', 'stock' => 0, 'reorder_level' => 0]);
    Product::factory()->create(['name' => 'Asin', 'sku' => null, 'stock' => 6, 'reorder_level' => 5]);
    Product::factory()->archived()->create(['name' => 'Lumang kape', 'sku' => 'COF-00', 'stock' => 0]);

    $response = $this->actingAs(User::factory()->create())->get(route('products.index', $query));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('products/index')
        ->where('products.data', fn ($products) => $products->pluck('name')->all() === $names));
})->with([
    'active products by name' => [[], ['Asin', 'Gatas', 'Kape']],
    'part of a name' => [['search' => 'kap'], ['Kape']],
    'part of a SKU' => [['search' => 'mlk'], ['Gatas']],
    'low and out of stock, emptiest first' => [['show' => 'restock'], ['Gatas', 'Kape']],
    'archived' => [['show' => 'archived'], ['Lumang kape']],
]);

test('only an admin receives the cost of a product', function () {
    $product = Product::factory()->create(['cost' => 21.75]);

    $this->actingAs(User::factory()->create())
        ->get(route('products.show', $product))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('products/show')->missing('product.cost'));
    $this->get(route('products.index'))
        ->assertInertia(fn (Assert $page) => $page->has('products.data', 1)->missing('products.data.0.cost'));

    $this->actingAs(User::factory()->admin()->create())
        ->get(route('products.show', $product))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('product.cost', '21.75'));
    $this->get(route('products.index'))
        ->assertInertia(fn (Assert $page) => $page->where('products.data.0.cost', '21.75'));
});

test('an admin can add a product with its opening stock', function () {
    $admin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)
        ->from(route('products.index'))
        ->post(route('products.store'), productInput(['opening_stock' => '48']));

    $product = Product::sole();
    $response->assertRedirect(route('products.index'))->assertSessionHasNoErrors();
    expect($product)
        ->name->toBe('Sardinas 155g')
        ->cost->toBe('21.75')
        ->price->toBe('26.00')
        ->stock->toBe(48)
        ->is_active->toBeTrue();
    $this->assertDatabaseHas('stock_movements', [
        'product_id' => $product->id,
        'user_id' => $admin->id,
        'type' => 'in',
        'quantity_change' => 48,
        'stock_after' => 48,
    ]);
});

test('an admin can add products without a SKU or opening stock', function () {
    $admin = User::factory()->admin()->create();
    Product::factory()->create(['sku' => null]);

    $response = $this->actingAs($admin)->post(route('products.store'), productInput(['sku' => '', 'opening_stock' => '']));

    $response->assertSessionHasNoErrors();
    expect(Product::firstWhere('name', 'Sardinas 155g'))->sku->toBeNull()->stock->toBe(0);
    $this->assertDatabaseEmpty('stock_movements');
});

test('invalid products are not saved', function (string $field, mixed $value) {
    Product::factory()->create(['sku' => 'TAKEN']);

    $response = $this->actingAs(User::factory()->admin()->create())
        ->post(route('products.store'), productInput([$field => $value]));

    $response->assertSessionHasErrors($field);
    $this->assertDatabaseCount('products', 1);
})->with([
    'no name' => ['name', ''],
    'a SKU that is taken' => ['sku', 'TAKEN'],
    'no cost' => ['cost', ''],
    'a negative price' => ['price', '-1'],
    'a price with three decimals' => ['price', '1.005'],
    'a price that is not a number' => ['price', 'abc'],
    'a negative reorder level' => ['reorder_level', '-1'],
    'a negative opening stock' => ['opening_stock', '-5'],
]);

test('editing a product changes its details but never its stock', function () {
    $product = Product::factory()->create(['sku' => 'CAN-02', 'stock' => 10]);

    $response = $this->actingAs(User::factory()->admin()->create())
        ->from(route('products.index'))
        ->put(route('products.update', $product), productInput(['stock' => 999, 'opening_stock' => 999]));

    $response->assertRedirect(route('products.index'))->assertSessionHasNoErrors();
    expect($product->fresh())->name->toBe('Sardinas 155g')->stock->toBe(10);
    $this->assertDatabaseEmpty('stock_movements');
});

test('an admin can archive and restore a product', function () {
    $product = Product::factory()->create();
    $this->actingAs(User::factory()->admin()->create());

    $this->delete(route('products.destroy', $product))->assertRedirect();
    expect($product->fresh()->is_active)->toBeFalse();

    $this->patch(route('products.restore', $product))->assertRedirect();
    expect($product->fresh()->is_active)->toBeTrue();
});

test('staff can not manage products', function (string $method, string $route) {
    $product = Product::factory()->archived()->create(['name' => 'Suka']);

    $response = $this->actingAs(User::factory()->create())
        ->call($method, route($route, $product), productInput());

    $response->assertForbidden();
    expect(Product::sole())->name->toBe('Suka')->is_active->toBeFalse();
})->with([
    ['POST', 'products.store'],
    ['PUT', 'products.update'],
    ['DELETE', 'products.destroy'],
    ['PATCH', 'products.restore'],
]);

test('the product list can be sorted', function (array $query, array $names) {
    Product::factory()->create(['name' => 'Asin', 'price' => 20, 'stock' => 5]);
    Product::factory()->create(['name' => 'Gatas', 'price' => 5, 'stock' => 9]);
    Product::factory()->create(['name' => 'Kape', 'price' => 11, 'stock' => 1]);

    $response = $this->actingAs(User::factory()->create())->get(route('products.index', $query));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('products.data', fn ($products) => $products->pluck('name')->all() === $names));
})->with([
    'lowest price first' => [['sort' => 'price', 'direction' => 'asc'], ['Gatas', 'Kape', 'Asin']],
    'highest stock first' => [['sort' => 'stock', 'direction' => 'desc'], ['Gatas', 'Asin', 'Kape']],
    'a column staff may not sort by' => [['sort' => 'cost'], ['Asin', 'Gatas', 'Kape']],
]);

test('the quick search finds active products without their cost', function () {
    Product::factory()->create(['name' => 'Kape', 'sku' => 'COF-01']);
    Product::factory()->create(['name' => 'Gatas', 'sku' => 'MLK-01']);
    Product::factory()->archived()->create(['name' => 'Lumang kape']);
    $this->actingAs(User::factory()->create());

    $this->getJson(route('products.search', ['q' => 'kap']))
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.name', 'Kape')
        ->assertJsonMissingPath('0.cost');
    $this->getJson(route('products.search', ['q' => ' ']))->assertOk()->assertExactJson([]);
});

test('guests can not use the quick search', function () {
    $this->getJson(route('products.search', ['q' => 'a']))->assertUnauthorized();
});
