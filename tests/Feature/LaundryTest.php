<?php

use App\Enums\LaundryStatus;
use App\Enums\PaidWith;
use App\Models\Customer;
use App\Models\LaundryOrder;
use App\Models\LaundryPrice;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Store;
use App\Models\User;
use App\Services\LaundryService;
use App\Services\SaleService;
use Inertia\Testing\AssertableInertia as Assert;

/** A laundry shop with an admin, two staff and a price list. The first staff member is logged in. */
function laundryShop(): array
{
    $store = Store::factory()->laundry()->create();
    $price = function (string $name, string $unit, float $price, float $minimum = 0) use ($store): LaundryPrice {
        $row = new LaundryPrice(compact('name', 'unit', 'price', 'minimum'));
        $row->store_id = $store->id;
        $row->save();

        return $row;
    };
    $shop = [
        'store' => $store,
        'admin' => User::factory()->admin()->for($store)->create(),
        'staff' => User::factory()->for($store)->create(),
        'other' => User::factory()->for($store)->create(),
        'kilo' => $price('Wash and fold', 'kilo', 60, 5),
        'piece' => $price('Comforter', 'piece', 180),
    ];
    test()->actingAs($shop['staff']);

    return $shop;
}

function orderInput(array $quantities, float $total, array $changes = []): array
{
    return [
        'customer_name' => 'Maria Santos',
        'items' => collect($quantities)->map(fn ($quantity, $id) => ['price_id' => $id, 'quantity' => $quantity])->values()->all(),
        'total' => $total,
        'bags' => 2,
        'due_at' => today()->addDay()->format('Y-m-d').' 17:00',
        ...$changes,
    ];
}

/** An order of ₱300 for someone new. */
function takeLaundry(array $shop, string $name = 'Maria Santos'): LaundryOrder
{
    $customer = Customer::query()->firstWhere('name', $name) ?? new Customer(['name' => $name, 'opening_balance' => 0]);

    return app(LaundryService::class)->take($shop['staff'], $customer, [$shop['kilo']->id => '5'], [
        'bags' => 1, 'note' => null, 'due_at' => now()->addDay()->startOfHour(),
    ]);
}

test('an order copies its prices, charges the minimum and gets the next number', function () {
    ['staff' => $staff, 'kilo' => $kilo, 'piece' => $piece] = laundryShop();

    $response = $this->post(route('laundry.store'), orderInput([$kilo->id => '3.2', $piece->id => '2'], 660, [
        'mobile' => '0917 123-4567', 'note' => 'Stain on the polo', 'amount' => '200.50', 'paid_with' => 'gcash',
    ]));

    $order = LaundryOrder::sole();
    $response->assertRedirect(route('laundry.show', $order))->assertSessionHasNoErrors();
    $kilo->update(['name' => 'Renamed', 'price' => 99]);
    $piece->delete();
    expect($order)->number->toBe(1)->total->toBe('660.00')->bags->toBe(2)->note->toBe('Stain on the polo')
        ->status->toBe(LaundryStatus::Received)->user_id->toBe($staff->id)
        ->and($order->due_at->format('Y-m-d H:i'))->toBe(today()->addDay()->format('Y-m-d').' 17:00')
        ->and($order->customer)->name->toBe('Maria Santos')->mobile->toBe('09171234567')
        ->and($order->items->map->only('name', 'quantity', 'price', 'amount')->all())->toBe([
            ['name' => 'Wash and fold', 'quantity' => '3.20', 'price' => '60.00', 'amount' => '300.00'],
            ['name' => 'Comforter', 'quantity' => '2.00', 'price' => '180.00', 'amount' => '360.00'],
        ])
        ->and($order->payments->sole())->amount->toBe('200.50')->paid_with->toBe(PaidWith::Gcash)->customer_id->toBe($order->customer_id);

    $this->post(route('laundry.store'), orderInput([$kilo->id => '5'], 495, ['customer_name' => null, 'customer_id' => $order->customer_id]))
        ->assertSessionHasNoErrors();
    expect(LaundryOrder::query()->latest('id')->first())->number->toBe(2)->customer_id->toBe($order->customer_id)
        ->and(Customer::sole()->mobile)->toBe('09171234567');

    $elsewhere = laundryShop();
    expect(takeLaundry($elsewhere)->number)->toBe(1);
});

test('half a centavo is rounded up, without the errors of decimals', function () {
    ['kilo' => $kilo] = laundryShop();
    // 5.55 times 59.90 is 332.445, but a computer makes it 332.44499999999994.
    $kilo->update(['price' => 59.90]);

    $this->post(route('laundry.store'), orderInput([$kilo->id => '5.55'], 332.45))->assertSessionHasNoErrors();

    expect(LaundryOrder::sole()->total)->toBe('332.45');
});

test('an order that can not be right saves nothing', function (array $changes, string $field) {
    $elsewhere = laundryShop();
    $shop = laundryShop();
    Customer::create(['name' => 'Ben']);
    $changes = array_map(fn ($change) => $change instanceof Closure ? $change($shop, $elsewhere) : $change, $changes);

    $response = $this->post(route('laundry.store'), orderInput([$shop['kilo']->id => '5'], 300, $changes));

    $response->assertSessionHasErrors($field);
    expect(Customer::sole()->name)->toBe('Ben');
    foreach (['laundry_orders', 'laundry_order_items', 'payments'] as $table) {
        $this->assertDatabaseEmpty($table);
    }
})->with([
    'nothing in it' => [['items' => []], 'items'],
    'no weight' => [['items' => fn ($shop) => [['price_id' => $shop['kilo']->id, 'quantity' => '0']]], 'items.0.quantity'],
    'half a comforter' => [['total' => 90, 'items' => fn ($shop) => [['price_id' => $shop['piece']->id, 'quantity' => '0.5']]], 'items'],
    'the same service twice' => [['total' => 600, 'items' => fn ($shop) => array_fill(0, 2, ['price_id' => $shop['kilo']->id, 'quantity' => '5'])], 'items.0.price_id'],
    'a price of another shop' => [['items' => fn ($shop, $elsewhere) => [['price_id' => $elsewhere['kilo']->id, 'quantity' => '5']]], 'items'],
    'a price that changed' => [['total' => 250], 'items'],
    'nobody' => [['customer_name' => null], 'customer_id'],
    'a name that is taken' => [['customer_name' => 'Ben'], 'customer_name'],
    'a number that is too short' => [['mobile' => '0917 123 456'], 'mobile'],
    'no bags' => [['bags' => 0], 'bags'],
    'ready yesterday' => [['due_at' => fn () => today()->subDay()->format('Y-m-d').' 17:00'], 'due_at'],
    'more money than it costs' => [['amount' => '300.01', 'paid_with' => 'cash'], 'amount'],
    'money from nowhere' => [['amount' => '300'], 'paid_with'],
    'money that does not exist' => [['amount' => '300', 'paid_with' => 'utang'], 'paid_with'],
]);

test('an order that is sent again is saved once', function () {
    ['kilo' => $kilo] = laundryShop();
    $input = orderInput([$kilo->id => '5'], 300, ['amount' => '100', 'paid_with' => 'cash', 'request_code' => 'abc123']);

    $this->post(route('laundry.store'), $input)->assertSessionHasNoErrors();
    $order = LaundryOrder::sole();
    $this->post(route('laundry.store'), $input)->assertSessionHasNoErrors()->assertRedirect(route('laundry.show', $order));
    foreach ([['amount' => '300'], ['bags' => 3], ['note' => 'No bleach'], ['customer_name' => 'Rosa']] as $change) {
        $this->post(route('laundry.store'), [...$input, ...$change])->assertSessionHasErrors('items');
    }

    $payment = ['amount' => '50', 'paid_with' => 'gcash', 'request_code' => 'def456'];
    $this->post(route('laundry.pay', $order), $payment)->assertSessionHasNoErrors();
    $this->post(route('laundry.pay', $order), $payment)->assertSessionHasNoErrors();
    $this->post(route('laundry.pay', $order), [...$payment, 'paid_with' => 'cash'])->assertSessionHasErrors('amount');

    expect(LaundryOrder::count())->toBe(1)
        ->and(Customer::count())->toBe(1)
        ->and(Payment::pluck('amount')->all())->toBe(['100.00', '50.00']);
});

test('an order moves through its steps and back', function () {
    $order = takeLaundry(laundryShop());
    $move = fn (string $status) => $this->patch(route('laundry.update', $order), ['status' => $status]);

    $move('washing')->assertSessionHasNoErrors();
    expect($order->fresh())->status->toBe(LaundryStatus::Washing)->ready_at->toBeNull();

    $this->freezeSecond();
    $readyAt = now();
    $move('ready');
    $this->travel(2)->days();
    $move('ready');
    expect($order->fresh())->status->toBe(LaundryStatus::Ready)
        ->and($order->fresh()->ready_at->equalTo($readyAt))->toBeTrue();

    $move('received');
    expect($order->fresh())->status->toBe(LaundryStatus::Received)->ready_at->toBeNull();

    foreach (['claimed', 'cancelled', 'lost', ''] as $status) {
        $move($status)->assertSessionHasErrors('status');
    }
});

test('laundry becomes utang only when it is handed over unpaid', function () {
    $shop = laundryShop();
    $order = takeLaundry($shop);
    $balance = fn () => Customer::query()->withBalance()->sole()->balance;
    app(LaundryService::class)->pay($order, $shop['staff'], '100');

    // Nobody owes anything while the shop still has the clothes.
    expect($balance())->toBe('0.00');
    $this->post(route('customers.payments.store', $order->customer_id), ['amount' => '10'])->assertSessionHasErrors('amount');

    $this->post(route('laundry.claim', $order), ['amount' => '50', 'paid_with' => 'cash'])->assertSessionHasErrors('utang');
    $this->post(route('laundry.claim', $order), ['amount' => '50', 'paid_with' => 'cash', 'utang' => 0])->assertSessionHasErrors('amount');
    $this->post(route('laundry.claim', $order), ['amount' => '201', 'paid_with' => 'cash', 'utang' => 0])->assertSessionHasErrors('amount');
    expect($order->fresh()->status)->toBe(LaundryStatus::Received)->and(Payment::count())->toBe(1);

    $this->post(route('laundry.claim', $order), ['amount' => '50', 'paid_with' => 'cash', 'utang' => 150])->assertSessionHasNoErrors();
    expect($order->fresh())->status->toBe(LaundryStatus::Claimed)->claimed_by->toBe($shop['staff']->id)->claimed_at->not->toBeNull()
        ->and($balance())->toBe('150.00');
    $this->get(route('customers.show', $order->customer_id))->assertInertia(fn (Assert $page) => $page
        ->has('entries', 1)
        ->where('entries.0.type', 'order')
        ->where('entries.0.amount', '150.00')
        ->where('entries.0.user.id', $shop['staff']->id));

    // A second tap does not take the money twice.
    $this->post(route('laundry.claim', $order), ['amount' => '50', 'paid_with' => 'cash', 'utang' => 100])->assertSessionHasErrors('order');
    $this->post(route('laundry.pay', $order), ['amount' => '50'])->assertSessionHasErrors('order');
    $this->patch(route('laundry.update', $order), ['status' => 'washing'])->assertSessionHasErrors('order');
    expect(Payment::count())->toBe(2);

    $this->post(route('customers.payments.store', $order->customer_id), ['amount' => '150', 'paid_with' => 'gcash'])->assertSessionHasNoErrors();
    expect($balance())->toBe('0.00')->and(Payment::query()->latest('id')->first()->paid_with)->toBe(PaidWith::Gcash);
});

test('laundry handed over by mistake can come back', function () {
    $shop = laundryShop();
    $order = takeLaundry($shop);
    $this->actingAs($shop['admin'])->patch(route('laundry.unclaim', $order))->assertSessionHasErrors('order');
    app(LaundryService::class)->claim($order, $shop['staff']);
    expect(Customer::query()->withBalance()->sole()->balance)->toBe('300.00');

    $this->actingAs($shop['other'])->patch(route('laundry.unclaim', $order))->assertForbidden();
    $this->actingAs($shop['staff'])->patch(route('laundry.unclaim', $order))->assertSessionHasNoErrors();

    expect($order->fresh())->status->toBe(LaundryStatus::Ready)->claimed_at->toBeNull()->claimed_by->toBeNull()->ready_at->not->toBeNull()
        ->and(Customer::query()->withBalance()->sole()->balance)->toBe('0.00');
});

test('only the one who took it in or an admin cancels an order', function () {
    $shop = laundryShop();
    $laundry = app(LaundryService::class);
    [$waiting, $claimed] = [takeLaundry($shop), takeLaundry($shop)];
    $laundry->pay($waiting, $shop['staff'], '300');
    $laundry->claim($claimed, $shop['staff']);

    $this->actingAs($shop['other'])->patch(route('laundry.cancel', $waiting))->assertForbidden();
    $this->actingAs($shop['staff'])->patch(route('laundry.cancel', $claimed))->assertForbidden();
    expect($waiting->fresh()->status)->toBe(LaundryStatus::Received)->and($claimed->fresh()->status)->toBe(LaundryStatus::Claimed);

    $this->patch(route('laundry.cancel', $waiting))->assertSessionHasNoErrors();
    $this->patch(route('laundry.cancel', $waiting))->assertSessionHasErrors('order');
    $this->actingAs($shop['admin'])->patch(route('laundry.cancel', $claimed))->assertSessionHasNoErrors();

    expect($waiting->fresh()->status)->toBe(LaundryStatus::Cancelled)
        ->and($waiting->payments()->sole()->undone_at)->not->toBeNull()
        ->and($claimed->fresh()->status)->toBe(LaundryStatus::Cancelled)
        ->and(Customer::query()->withBalance()->sole()->balance)->toBe('0.00');
});

test('the day keeps cash, GCash and utang of laundry apart', function () {
    $shop = laundryShop();
    $laundry = app(LaundryService::class);
    $customer = Customer::create(['name' => 'Rosa', 'opening_balance' => 500]);
    $soap = Product::factory()->for($shop['store'])->create(['price' => 10, 'stock' => 10]);
    $day = function (string $date): array {
        $props = $this->get(route('sales.index', ['date' => $date]))->assertOk()->inertiaProps();

        return [
            'cash' => (float) $props['totals']['cash'], 'givenBack' => (float) $props['totals']['givenBack'], 'paid' => (float) $props['totals']['paid'],
            ...array_map(floatval(...), collect($props['laundry'])->except('payments')->all()),
            'payments' => count($props['laundry']['payments']),
        ];
    };

    $this->travelTo('2026-12-25 10:00');
    $first = takeLaundry($shop);
    $second = takeLaundry($shop, 'Ben');
    $laundry->pay($first, $shop['staff'], '120');
    $laundry->pay($second, $shop['staff'], '200', PaidWith::Gcash);
    app(SaleService::class)->record($shop['staff'], [$soap->id => 2]);
    app(SaleService::class)->pay($customer, $shop['staff'], '40');
    app(SaleService::class)->pay($customer, $shop['staff'], '60', PaidWith::Gcash);
    $laundry->claim($second, $shop['staff']);

    $this->travelTo('2026-12-26 10:00');
    $laundry->cancel($first);
    $laundry->cancel($second);

    $this->travelTo('2026-12-27 10:00');
    $third = takeLaundry($shop);
    $laundry->claim($third, $shop['staff'], '250');

    expect($day('2026-12-25'))->toBe(['cash' => 180.0, 'givenBack' => 0.0, 'paid' => 40.0, 'count' => 0.0, 'total' => 0.0, 'gcash' => 260.0, 'utang' => 0.0, 'payments' => 4])
        ->and($day('2026-12-26'))->toBe(['cash' => -120.0, 'givenBack' => 120.0, 'paid' => 0.0, 'count' => 0.0, 'total' => 0.0, 'gcash' => -200.0, 'utang' => 0.0, 'payments' => 0])
        ->and($day('2026-12-27'))->toBe(['cash' => 250.0, 'givenBack' => 0.0, 'paid' => 0.0, 'count' => 1.0, 'total' => 300.0, 'gcash' => 0.0, 'utang' => 50.0, 'payments' => 1]);
});

test('the home page of the shop shows what is there, the most urgent first', function () {
    $shop = laundryShop();
    $laundry = app(LaundryService::class);
    [$first, $second, $gone] = [takeLaundry($shop), takeLaundry($shop, 'Ben'), takeLaundry($shop, 'Ñora')];
    $second->forceFill(['due_at' => now()->subHour()])->save();
    $laundry->pay($first, $shop['staff'], '120.50');
    $laundry->claim($gone, $shop['staff'], '300');

    $this->get(route('dashboard'))->assertRedirect(route('laundry.index'));
    $this->get(route('laundry.index'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('laundry/index')
        ->where('auth.user.store.type', 'laundry')
        ->where('orders', fn ($orders) => $orders->pluck('number')->all() === [2, 1])
        ->where('orders.1.paid', '120.50')
        ->where('orders.0.paid', null)
        ->where('orders.0.customer.name', 'Ben')
        ->has('orders.0.items', 1));

    foreach (['3' => 1, 'ora' => 1, 'Maria' => 0, '' => 1] as $search => $count) {
        $this->get(route('laundry.claimed', ['search' => $search]))->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('laundry/claimed')
            ->has('orders.data', $count));
    }
    $this->get(route('laundry.show', $gone))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('laundry/show')
        ->where('order.claimer.id', $shop['staff']->id)
        ->has('order.payments', 1));
    $this->get(route('laundry.create'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('laundry/create')
        ->has('prices', 2)
        ->has('customers', 3));
});

test('the admin of a laundry shop also sees when the fee is due, and staff do not', function () {
    $shop = laundryShop();
    $shop['store']->update(['monthly_fee' => 300, 'due_on' => today()->subDay()]);

    $this->get(route('laundry.index'))->assertInertia(fn (Assert $page) => $page->where('fee', null));
    $this->actingAs($shop['admin'])->get(route('laundry.index'))->assertInertia(fn (Assert $page) => $page->where('fee.is_late', true));
});

test('an admin keeps the price list, and staff can not', function () {
    $shop = laundryShop();
    $input = ['name' => 'Full load', 'unit' => 'load', 'price' => '220', 'minimum' => '8'];

    $this->get(route('laundry.prices.index'))->assertForbidden();
    $this->post(route('laundry.prices.store'), $input)->assertForbidden();
    $this->put(route('laundry.prices.update', $shop['kilo']), $input)->assertForbidden();
    $this->delete(route('laundry.prices.destroy', $shop['kilo']))->assertForbidden();

    $this->actingAs($shop['admin']);
    $this->post(route('laundry.prices.store'), $input)->assertSessionHasNoErrors();
    // Only kilos have a minimum.
    expect(LaundryPrice::firstWhere('name', 'Full load'))->price->toBe('220.00')->minimum->toBe('0.00');
    $this->post(route('laundry.prices.store'), $input)->assertSessionHasErrors('name');
    $this->post(route('laundry.prices.store'), [...$input, 'name' => 'Ironing', 'unit' => 'hour'])->assertSessionHasErrors('unit');
    $this->put(route('laundry.prices.update', $shop['kilo']), ['name' => 'Wash and fold', 'unit' => 'kilo', 'price' => '65'])->assertSessionHasNoErrors();
    expect($shop['kilo']->fresh())->price->toBe('65.00')->minimum->toBe('0.00');
    $this->delete(route('laundry.prices.destroy', $shop['piece']))->assertSessionHasNoErrors();
    $this->get(route('laundry.prices.index'))->assertInertia(fn (Assert $page) => $page
        ->where('prices', fn ($prices) => $prices->pluck('name')->all() === ['Wash and fold', 'Full load']));
});

test('a sari-sari store has no laundry pages', function () {
    $this->actingAs(User::factory()->admin()->create());

    foreach (['laundry.index', 'laundry.claimed', 'laundry.create', 'laundry.prices.index'] as $route) {
        $this->get(route($route))->assertForbidden();
    }
    $this->post(route('laundry.store'), [])->assertForbidden();
    $this->get(route('sales.index'))->assertOk()->assertInertia(fn (Assert $page) => $page->where('laundry', null));
});

test('orders and prices of another shop are not found', function (string $method, string $route, string $record, array $input = []) {
    $theirs = laundryShop();
    $theirs['order'] = takeLaundry($theirs);
    app(LaundryService::class)->pay($theirs['order'], $theirs['staff'], '100');
    $this->actingAs(laundryShop()['admin']);

    $this->call($method, route($route, $theirs[$record]), $input)->assertNotFound();

    expect(LaundryOrder::query()->withoutGlobalScopes()->sole()->status)->toBe(LaundryStatus::Received)
        ->and(LaundryPrice::query()->withoutGlobalScopes()->find($theirs['kilo']->id)->price)->toBe('60.00')
        ->and(Payment::query()->withoutGlobalScopes()->sole()->undone_at)->toBeNull();
    foreach (['laundry.index' => 'orders', 'laundry.claimed' => 'orders.data', 'laundry.create' => 'customers', 'sales.index' => 'laundry.payments'] as $page => $list) {
        $this->get(route($page))->assertInertia(fn (Assert $page) => $page->has($list, 0));
    }
})->with([
    ['GET', 'laundry.show', 'order'],
    ['PATCH', 'laundry.update', 'order', ['status' => 'ready']],
    ['POST', 'laundry.pay', 'order', ['amount' => 1]],
    ['POST', 'laundry.claim', 'order', ['utang' => 200]],
    ['PATCH', 'laundry.unclaim', 'order'],
    ['PATCH', 'laundry.cancel', 'order'],
    ['PUT', 'laundry.prices.update', 'kilo', ['name' => 'Mine', 'unit' => 'kilo', 'price' => 1]],
    ['DELETE', 'laundry.prices.destroy', 'kilo'],
]);

test('an admin corrects the mobile number of a customer', function () {
    $shop = laundryShop();
    $customer = Customer::create(['name' => 'Rosa', 'mobile' => '09171234567']);
    $this->actingAs($shop['admin']);

    $this->put(route('customers.update', $customer), ['name' => 'Rosa', 'mobile' => '12345'])->assertSessionHasErrors('mobile');
    $this->put(route('customers.update', $customer), ['name' => 'Rosa', 'mobile' => '+63 918 765 4321'])->assertSessionHasNoErrors();
    expect($customer->fresh()->mobile)->toBe('+639187654321');

    $this->put(route('customers.update', $customer), ['name' => 'Rosa', 'mobile' => ''])->assertSessionHasNoErrors();
    expect($customer->fresh()->mobile)->toBeNull();
});
