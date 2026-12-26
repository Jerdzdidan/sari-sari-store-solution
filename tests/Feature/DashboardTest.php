<?php

use App\Enums\MovementType;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\StockService;
use Inertia\Testing\AssertableInertia as Assert;

test('the dashboard counts active products and lists the emptiest shelf first', function () {
    Product::factory()->create(['name' => 'Plenty', 'stock' => 6, 'reorder_level' => 5, 'cost' => 10.50]);
    Product::factory()->create(['name' => 'Low', 'stock' => 5, 'reorder_level' => 5, 'cost' => 2]);
    Product::factory()->create(['name' => 'Out', 'stock' => 0, 'reorder_level' => 0, 'cost' => 99]);
    Product::factory()->archived()->create(['stock' => 1, 'reorder_level' => 5, 'cost' => 1000]);

    $response = $this->actingAs(User::factory()->admin()->create())->get(route('dashboard'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('dashboard')
        ->where('productCount', 3)
        ->where('restockCount', 2)
        ->where('stockValue', 73)
        ->has('restock', 2)
        ->where('restock.0.name', 'Out')
        ->where('restock.1.name', 'Low'));
});

test('staff do not see the stock value', function () {
    Product::factory()->create();

    $response = $this->actingAs(User::factory()->create())->get(route('dashboard'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('productCount', 1)
        ->where('stockValue', null));
});

test('the chart counts goods that moved, not counts, opening stock or undone changes', function () {
    $user = User::factory()->create();
    $product = Product::factory()->create(['name' => 'Kape', 'stock' => 100]);
    $stock = app(StockService::class);

    $this->travelTo(today()->subDays(8)->addHours(9));
    $stock->record($product, $user, MovementType::Out, 4);
    $this->travelTo(today()->addDays(7)->addHours(9));
    $stock->record($product, $user, MovementType::In, 50, StockMovement::OPENING);
    $stock->record($product, $user, MovementType::In, 12);
    $stock->record($product, $user, MovementType::Out, 3);
    $stock->record($product, $user, MovementType::Out, 2, 'Expired');
    $stock->record($product, $user, MovementType::Adjust, 60);
    $stock->undo($stock->record($product, $user, MovementType::Out, 30));
    $yesterday = today()->toDateString();
    $this->travelBack();

    $this->actingAs($user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('days', 7)
        ->has('flow', 7)
        ->where('flow.5', ['date' => $yesterday, 'in' => 12, 'out' => 5])
        ->where('flow.6.out', 0)
        ->where('wentOutBefore', 4)
        ->has('fastMovers', 1)
        ->where('fastMovers.0.name', 'Kape')
        ->where('fastMovers.0.total', 5));
    $this->get(route('dashboard', ['days' => 30]))->assertInertia(fn (Assert $page) => $page
        ->has('flow', 30)
        ->where('fastMovers.0.total', 9));
});
