<?php

use App\Enums\MovementType;
use App\Enums\Role;
use App\Enums\StoreType;
use App\Models\Customer;
use App\Models\LaundryPrice;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Services\LaundryService;
use App\Services\SaleService;
use App\Services\StockService;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

function storeInput(array $changes = []): array
{
    return [
        'name' => 'Tindahan ni Rosa',
        'admin_name' => 'Rosa Cruz',
        'username' => 'Rosa',
        'password' => 'tindahan-2026',
        ...$changes,
    ];
}

/** A second store with one of everything, and the admin of the first store. */
function twoStores(): array
{
    $mine = Store::factory()->create();
    $theirs = Store::factory()->create();
    $them = User::factory()->for($theirs)->create();
    $product = Product::factory()->for($theirs)->create(['name' => 'Their product', 'sku' => 'SAME-01', 'stock' => 50, 'price' => 10]);
    $customer = new Customer(['name' => 'Their customer']);
    $customer->store_id = $theirs->id;
    $customer->save();
    $sale = app(SaleService::class)->record($them, [$product->id => 3], $customer);
    $payment = app(SaleService::class)->pay($customer, $them, '5');
    $movement = app(StockService::class)->record($product, $them, MovementType::Out, 1);

    return [
        'admin' => User::factory()->admin()->for($mine)->create(),
        'staff' => $them,
        ...compact('product', 'customer', 'sale', 'payment', 'movement'),
    ];
}

test('the owner adds a store together with its first admin', function () {
    $response = $this->actingAs(User::factory()->owner()->create())->post(route('stores.store'), storeInput());

    $store = Store::sole();
    $response->assertRedirect(route('stores.show', $store))->assertSessionHasNoErrors();
    $admin = User::firstWhere('username', 'rosa');
    expect($store)->name->toBe('Tindahan ni Rosa')->type->toBe(StoreType::SariSari)
        ->and($admin)->name->toBe('Rosa Cruz')->role->toBe(Role::Admin)->store_id->toBe($store->id)
        ->and(Hash::check('tindahan-2026', $admin->password))->toBeTrue();
});

test('the owner chooses what kind of store it is, and can correct it', function () {
    $this->actingAs(User::factory()->owner()->create());

    $this->post(route('stores.store'), storeInput(['name' => 'Bula Laundry', 'type' => 'laundry']))->assertSessionHasNoErrors();
    $store = Store::sole();
    expect($store->type)->toBe(StoreType::Laundry);

    $this->put(route('stores.update', $store), ['name' => 'Bula'])->assertSessionHasNoErrors();
    expect($store->fresh()->type)->toBe(StoreType::Laundry);

    $this->put(route('stores.update', $store), ['name' => 'Bula', 'type' => 'sari-sari'])->assertSessionHasNoErrors();
    expect($store->fresh()->type)->toBe(StoreType::SariSari);
});

test('a store is not saved when its admin is invalid', function (string $field, string $value) {
    User::factory()->create(['username' => 'taken']);

    $response = $this->actingAs(User::factory()->owner()->create())
        ->post(route('stores.store'), storeInput([$field => $value]));

    $response->assertSessionHasErrors($field);
    expect(Store::firstWhere('name', 'Tindahan ni Rosa'))->toBeNull();
})->with([
    'no store name' => ['name', ''],
    'an unknown kind of store' => ['type', 'bakery'],
    'no admin name' => ['admin_name', ''],
    'a username of another store' => ['username', 'Taken'],
    'a short password' => ['password', '1234567'],
]);

test('the owner sees how busy each store is', function () {
    ['staff' => $staff] = twoStores();
    app(SaleService::class)->cancel(
        app(SaleService::class)->record($staff, [Product::sole()->id => 2]), $staff,
    );

    $response = $this->actingAs(User::factory()->owner()->create())->get(route('stores.index'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('stores/index')
        ->has('stores', 2)
        ->where('stores', fn ($stores) => $stores->firstWhere('id', $staff->store_id)['sales_count'] === 1
            && (float) $stores->firstWhere('id', $staff->store_id)['sales_sum_total'] === 30.0
            && $stores->firstWhere('id', $staff->store_id)['last_active_at'] !== null));
    $this->get(route('stores.show', $staff->store_id))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('stores/show')
        ->where('store.products_count', 1)
        ->has('staff', 1)
        ->missing('staff.0.password'));
});

test('the owner sees how busy a laundry shop is', function () {
    $store = Store::factory()->laundry()->create();
    $staff = User::factory()->for($store)->create();
    $price = $store->hasMany(LaundryPrice::class)->create(['name' => 'Wash', 'unit' => 'kilo', 'price' => 50]);
    $laundry = app(LaundryService::class);
    $take = fn () => $laundry->take($staff, new Customer(['name' => fake()->unique()->name()]), [$price->id => '7'], ['bags' => 1, 'note' => null, 'due_at' => now()]);
    $this->travelTo(now()->subDays(40), $take);
    $take();
    $laundry->cancel($take());

    $response = $this->actingAs(User::factory()->owner()->create())->get(route('stores.show', $store));

    $response->assertInertia(fn (Assert $page) => $page
        ->where('store.type', 'laundry')
        ->where('store.orders_count', 1)
        ->where('store.orders_sum_total', fn ($sum) => (float) $sum === 350.0)
        ->where('store.last_active_at', null)
        ->has('store.last_order_at'));
});

test('the owner lands on the stores and can rename one', function () {
    $store = Store::factory()->create();
    $this->actingAs(User::factory()->owner()->create());

    $this->get(route('dashboard'))->assertRedirect(route('stores.index'));
    $this->put(route('stores.update', $store), ['name' => 'Bagong pangalan'])->assertSessionHasNoErrors();

    expect($store->fresh()->name)->toBe('Bagong pangalan');
});

test('the owner pauses and resumes a store', function () {
    $store = Store::factory()->create();
    $this->actingAs(User::factory()->owner()->create());
    $this->freezeSecond();
    $pausedAt = now();

    $this->patch(route('stores.pause', $store));
    $this->travel(2)->days();
    $this->patch(route('stores.pause', $store));

    expect($store->fresh()->paused_at->equalTo($pausedAt))->toBeTrue();
    $this->get(route('stores.show', $store))->assertOk()->assertInertia(fn (Assert $page) => $page->has('store.paused_at'));

    $this->patch(route('stores.resume', $store));

    expect($store->fresh()->paused_at)->toBeNull();
});

test('nobody in a paused store can use the app', function (string $role) {
    ['admin' => $other, 'staff' => $user, 'product' => $product] = twoStores();
    $user->forceFill(['role' => $role])->save();
    $user->store->forceFill(['paused_at' => now()])->save();
    $this->actingAs($user->fresh());

    foreach (['dashboard', 'products.index', 'sales.create', 'customers.index', 'history', 'account', 'staff.index'] as $route) {
        $this->get(route($route))->assertRedirect(route('paused'));
    }
    $this->post(route('sales.store'), [
        'items' => [['product_id' => $product->id, 'quantity' => 1]], 'total' => 10, 'is_utang' => false,
    ])->assertRedirect(route('paused'));
    $this->getJson(route('products.search', ['q' => 'their']))->assertForbidden();
    $this->get(route('paused'))->assertOk()->assertInertia(fn (Assert $page) => $page->component('paused'));

    $this->assertDatabaseCount('sales', 1);
    $this->actingAs($other)->get(route('dashboard'))->assertOk();
})->with(['admin', 'staff']);

test('a paused store opens again with its records', function () {
    ['staff' => $staff, 'product' => $product] = twoStores();
    $staff->store->forceFill(['paused_at' => now()])->save();
    $this->post(route('login.store'), ['username' => $staff->username, 'password' => 'password']);
    $this->get(route('dashboard'))->assertRedirect(route('paused'));

    $staff->store->forceFill(['paused_at' => null])->save();
    Auth::forgetGuards();

    $this->get(route('paused'))->assertRedirect(route('dashboard'));
    $this->get(route('products.show', $product))->assertOk();
});

test('someone in a paused store can log out', function () {
    $user = User::factory()->for(Store::factory()->state(['paused_at' => now()]))->create();

    $this->actingAs($user)->post(route('logout'));

    $this->assertGuest();
});

test('the owner manages the accounts of a store', function () {
    $store = Store::factory()->create();
    $this->actingAs(User::factory()->owner()->create());
    $input = ['name' => 'Jun', 'username' => 'jun', 'role' => 'staff', 'password' => 'tindahan-2026'];

    $this->post(route('staff.store'), $input)->assertSessionHasErrors('store_id');
    $this->post(route('staff.store'), [...$input, 'store_id' => $store->id])->assertRedirect(route('stores.show', $store));
    $jun = User::firstWhere('username', 'jun');
    expect($jun->store_id)->toBe($store->id);

    $this->put(route('staff.update', $jun), [...$input, 'password' => 'bagong-password'])->assertRedirect(route('stores.show', $store));
    expect(Hash::check('bagong-password', $jun->fresh()->password))->toBeTrue();

    $this->delete(route('staff.destroy', $jun))->assertRedirect(route('stores.show', $store));
    $this->assertSoftDeleted($jun);
});

test('only the owner reaches the stores', function (string $role, string $method, string $route) {
    $user = User::factory()->create(['role' => $role]);

    $response = $this->actingAs($user)->call($method, route($route, $user->store_id), storeInput());

    $response->assertForbidden();
    $this->assertDatabaseCount('stores', 1);
})->with(['admin', 'staff'])->with([
    ['GET', 'stores.index'],
    ['POST', 'stores.store'],
    ['GET', 'stores.show'],
    ['PUT', 'stores.update'],
    ['PATCH', 'stores.pause'],
    ['PATCH', 'stores.resume'],
    ['POST', 'stores.payments.store'],
]);

test('the owner has no pages of a store', function (string $route) {
    $this->actingAs(User::factory()->owner()->create())->get(route($route))->assertForbidden();
})->with([
    'products.index', 'products.search', 'history', 'sales.index', 'sales.create', 'customers.index', 'staff.index',
    'laundry.index', 'laundry.claimed', 'laundry.create', 'laundry.prices.index',
]);

test('nobody can become an owner through the account form', function (string $as) {
    $user = User::factory()->{$as}()->create();
    $store = Store::query()->first() ?? Store::factory()->create();

    $response = $this->actingAs($user)->post(route('staff.store'), [
        'name' => 'Jun', 'username' => 'jun', 'role' => 'owner', 'password' => 'tindahan-2026', 'store_id' => $store->id,
    ]);

    $response->assertSessionHasErrors('role');
    $this->assertDatabaseCount('users', 1);
})->with(['admin', 'owner']);

test('an admin can not add an account to another store', function () {
    ['admin' => $admin, 'staff' => $them] = twoStores();

    $this->actingAs($admin)->post(route('staff.store'), [
        'name' => 'Jun', 'username' => 'jun', 'role' => 'admin', 'password' => 'tindahan-2026', 'store_id' => $them->store_id,
    ])->assertSessionHasNoErrors();

    expect(User::firstWhere('username', 'jun')->store_id)->toBe($admin->store_id);
});

test('records of another store are not found', function (string $method, string $route, string $record, array $input = []) {
    $records = twoStores();

    $response = $this->actingAs($records['admin'])->call($method, route($route, $records[$record]), $input);

    $response->assertNotFound();
    expect($records['product']->fresh())->stock->toBe(46)->is_active->toBeTrue()->name->toBe('Their product')
        ->and($records['sale']->fresh()->cancelled_at)->toBeNull()
        ->and($records['payment']->fresh()->undone_at)->toBeNull()
        ->and($records['movement']->fresh()->undone_at)->toBeNull()
        ->and($records['staff']->fresh()->deleted_at)->toBeNull();
    $this->assertDatabaseCount('payments', 1);
})->with([
    ['GET', 'products.show', 'product'],
    ['PUT', 'products.update', 'product', ['name' => 'Mine', 'cost' => 1, 'price' => 1, 'reorder_level' => 1]],
    ['DELETE', 'products.destroy', 'product'],
    ['PATCH', 'products.restore', 'product'],
    ['POST', 'products.movements.store', 'product', ['type' => 'out', 'quantity' => 1]],
    ['PATCH', 'movements.undo', 'movement'],
    ['PATCH', 'sales.cancel', 'sale'],
    ['GET', 'customers.show', 'customer'],
    ['PUT', 'customers.update', 'customer', ['name' => 'Mine']],
    ['POST', 'customers.payments.store', 'customer', ['amount' => 1]],
    ['PATCH', 'payments.undo', 'payment'],
    ['PUT', 'staff.update', 'staff', ['name' => 'Mine', 'username' => 'mine', 'role' => 'staff']],
    ['DELETE', 'staff.destroy', 'staff'],
]);

test('pages and totals leave out other stores', function () {
    ['admin' => $admin] = twoStores();
    $this->actingAs($admin);

    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.store.id', $admin->store_id)
        ->where('restockCount', 0)
        ->where('productCount', 0)
        ->where('stockValue', 0)
        ->where('soldToday', 0)
        ->where('owed', 0)
        ->where('wentOutBefore', 0)
        ->where('flow.6.out', 0)
        ->has('fastMovers', 0)
        ->has('restock', 0)
        ->has('movements', 0));
    $this->get(route('products.index'))->assertInertia(fn (Assert $page) => $page->has('products.data', 0));
    $this->get(route('products.search', ['q' => 'their']))->assertExactJson([]);
    $this->get(route('history'))->assertInertia(fn (Assert $page) => $page->has('movements.data', 0));
    $this->get(route('sales.create'))->assertInertia(fn (Assert $page) => $page->has('products', 0)->has('customers', 0));
    $this->get(route('sales.index'))->assertInertia(fn (Assert $page) => $page
        ->has('sales.data', 0)
        ->where('totals', fn ($totals) => $totals->sum() === 0 || $totals->sum() === 0.0));
    $this->get(route('customers.index'))->assertInertia(fn (Assert $page) => $page->has('customers', 0));
    $this->get(route('staff.index'))->assertInertia(fn (Assert $page) => $page
        ->has('staff', 1)
        ->where('staff.0.id', $admin->id));
});

test('a sale can not use a product or customer of another store', function () {
    ['admin' => $admin, 'product' => $theirs, 'customer' => $customer] = twoStores();
    $mine = Product::factory()->create(['store_id' => $admin->store_id, 'price' => 10]);
    $this->actingAs($admin);

    $this->post(route('sales.store'), [
        'items' => [['product_id' => $theirs->id, 'quantity' => 1]], 'total' => 10, 'is_utang' => false,
    ])->assertSessionHasErrors('items');
    $this->post(route('sales.store'), [
        'items' => [['product_id' => $mine->id, 'quantity' => 1]], 'total' => 10, 'is_utang' => true, 'customer_id' => $customer->id,
    ])->assertSessionHasErrors('customer_id');

    $this->assertDatabaseCount('sales', 1);
});

test('two stores can use the same SKU and customer name', function () {
    ['admin' => $admin] = twoStores();
    $this->actingAs($admin);

    $this->post(route('products.store'), [
        'name' => 'Mine', 'sku' => 'SAME-01', 'cost' => 1, 'price' => 2, 'reorder_level' => 1,
    ])->assertSessionHasNoErrors();
    $this->post(route('customers.store'), ['name' => 'Their customer'])->assertSessionHasNoErrors();

    expect(Product::sole()->store_id)->toBe($admin->store_id)
        ->and(Customer::sole()->store_id)->toBe($admin->store_id);
});
