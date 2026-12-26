<?php

use App\Enums\MovementType;
use App\Models\Product;
use App\Models\User;
use App\Services\StockService;
use Inertia\Testing\AssertableInertia as Assert;

test('staff can record a stock movement', function (string $type, int $quantity, int $change, int $stockAfter) {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['stock' => 10]);

    $response = $this->actingAs($staff)
        ->from(route('products.index'))
        ->post(route('products.movements.store', $product), [
            'type' => $type,
            'quantity' => $quantity,
            'reason' => 'Bilang ni Nena',
        ]);

    $response->assertRedirect(route('products.index'))->assertSessionHasNoErrors();
    expect($product->fresh()->stock)->toBe($stockAfter);
    $this->assertDatabaseHas('stock_movements', [
        'product_id' => $product->id,
        'user_id' => $staff->id,
        'type' => $type,
        'quantity_change' => $change,
        'stock_after' => $stockAfter,
        'reason' => 'Bilang ni Nena',
    ]);
})->with([
    'stock in' => ['in', 5, 5, 15],
    'stock out' => ['out', 3, -3, 7],
    'the last piece out' => ['out', 10, -10, 0],
    'a count below the record' => ['adjust', 8, -2, 8],
    'a count above the record' => ['adjust', 12, 2, 12],
    'an empty shelf' => ['adjust', 0, -10, 0],
]);

test('stock can not go below zero', function () {
    $product = Product::factory()->create(['stock' => 10]);

    $response = $this->actingAs(User::factory()->create())
        ->post(route('products.movements.store', $product), ['type' => 'out', 'quantity' => 11]);

    $response->assertSessionHasErrors(['quantity' => 'You only have 10 in stock.']);
    expect($product->fresh()->stock)->toBe(10);
    $this->assertDatabaseEmpty('stock_movements');
});

test('the stock of an archived product can not change', function () {
    $product = Product::factory()->archived()->create(['stock' => 10]);

    $response = $this->actingAs(User::factory()->create())
        ->post(route('products.movements.store', $product), ['type' => 'in', 'quantity' => 5]);

    $response->assertSessionHasErrors('quantity');
    expect($product->fresh()->stock)->toBe(10);
    $this->assertDatabaseEmpty('stock_movements');
});

test('invalid stock movements are not saved', function (array $input, string $field) {
    $product = Product::factory()->create(['stock' => 10]);

    $response = $this->actingAs(User::factory()->create())
        ->post(route('products.movements.store', $product), $input);

    $response->assertSessionHasErrors($field);
    expect($product->fresh()->stock)->toBe(10);
    $this->assertDatabaseEmpty('stock_movements');
})->with([
    'no type' => [['quantity' => 1], 'type'],
    'an unknown type' => [['type' => 'gift', 'quantity' => 1], 'type'],
    'no quantity' => [['type' => 'in'], 'quantity'],
    'zero in' => [['type' => 'in', 'quantity' => 0], 'quantity'],
    'a negative stock out' => [['type' => 'out', 'quantity' => -5], 'quantity'],
    'a negative count' => [['type' => 'adjust', 'quantity' => -1], 'quantity'],
    'half a piece' => [['type' => 'out', 'quantity' => 1.5], 'quantity'],
    'a typing mistake' => [['type' => 'in', 'quantity' => 100001], 'quantity'],
]);

test('guests can not record a stock movement', function () {
    $product = Product::factory()->create(['stock' => 10]);

    $response = $this->post(route('products.movements.store', $product), ['type' => 'in', 'quantity' => 5]);

    $response->assertRedirect(route('login'));
    expect($product->fresh()->stock)->toBe(10);
});

test('the history shows the newest movement first and keeps the name of removed staff', function () {
    $staff = User::factory()->create(['name' => 'Jun Santos']);
    $product = Product::factory()->create(['name' => 'Kape', 'stock' => 10]);
    app(StockService::class)->record($product, $staff, MovementType::In, 5);
    app(StockService::class)->record($product, $staff, MovementType::Out, 3, 'Sold');
    $staff->delete();

    $response = $this->actingAs(User::factory()->create())->get(route('history'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('history')
        ->has('movements.data', 2)
        ->where('movements.data.0.quantity_change', -3)
        ->where('movements.data.0.stock_after', 12)
        ->where('movements.data.0.reason', 'Sold')
        ->where('movements.data.0.product.name', 'Kape')
        ->where('movements.data.0.user.name', 'Jun Santos')
        ->where('movements.data.1.quantity_change', 5));
});

test('the history can show one type of movement', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create(['stock' => 10]);
    app(StockService::class)->record($product, $user, MovementType::In, 5);
    app(StockService::class)->record($product, $user, MovementType::Out, 3);

    $response = $this->actingAs($user)->get(route('history', ['type' => 'out']));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('type', 'out')
        ->has('movements.data', 1)
        ->where('movements.data.0.quantity_change', -3));
});

test('the person who made a change or an admin can undo it', function (bool $byAdmin) {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['stock' => 10]);
    $movement = app(StockService::class)->record($product, $staff, MovementType::Out, 3);

    $response = $this->actingAs($byAdmin ? User::factory()->admin()->create() : $staff)
        ->patch(route('movements.undo', $movement));

    $response->assertRedirect()->assertSessionHasNoErrors();
    expect($product->fresh()->stock)->toBe(10)
        ->and($movement->fresh()->undone_at)->not->toBeNull();
})->with(['the person' => false, 'an admin' => true]);

test('staff can not undo the change of someone else', function () {
    $product = Product::factory()->create(['stock' => 10]);
    $movement = app(StockService::class)->record($product, User::factory()->create(), MovementType::Out, 3);

    $response = $this->actingAs(User::factory()->create())->patch(route('movements.undo', $movement));

    $response->assertForbidden();
    expect($product->fresh()->stock)->toBe(7);
});

test('only the newest change can be undone, one at a time', function () {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['stock' => 10]);
    $first = app(StockService::class)->record($product, $staff, MovementType::Out, 3);
    $second = app(StockService::class)->record($product, $staff, MovementType::Adjust, 20);
    $this->actingAs($staff);

    $this->patch(route('movements.undo', $first))->assertSessionHasErrors('undo');
    expect($product->fresh()->stock)->toBe(20);

    $this->patch(route('movements.undo', $second))->assertSessionHasNoErrors();
    $this->patch(route('movements.undo', $second))->assertSessionHasErrors('undo');
    expect($product->fresh()->stock)->toBe(7);
});
