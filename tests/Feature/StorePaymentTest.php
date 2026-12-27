<?php

use App\Models\Store;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo('2026-12-26 10:00');
    $this->actingAs(User::factory()->owner()->create());
});

function storeDue(?string $day, array $attributes = []): Store
{
    return Store::factory()->create(['monthly_fee' => $day ? 99 : null, 'due_on' => $day, ...$attributes]);
}

test('the owner sets a fee and removes it again', function () {
    $store = storeDue(null);

    $this->put(route('stores.update', $store), ['name' => 'Rosa', 'monthly_fee' => '99.50', 'due_on' => '2027-01-31'])
        ->assertSessionHasNoErrors();
    expect($store->fresh())->monthly_fee->toBe('99.50')
        ->and($store->fresh()->due_on->toDateString())->toBe('2027-01-31');

    $this->put(route('stores.update', $store), ['name' => 'Rosa', 'monthly_fee' => '', 'due_on' => '2027-01-31'])
        ->assertSessionHasNoErrors();
    expect($store->fresh())->monthly_fee->toBeNull()->due_on->toBeNull();
});

test('a new store can start with a fee', function () {
    $this->post(route('stores.store'), [
        'name' => 'Rosa', 'admin_name' => 'Rosa Cruz', 'username' => 'rosa', 'password' => 'tindahan-2026',
        'monthly_fee' => '99', 'due_on' => '2027-01-26',
    ])->assertSessionHasNoErrors();

    expect(Store::sole())->monthly_fee->toBe('99.00')
        ->and(Store::sole()->due_on->toDateString())->toBe('2027-01-26');
});

test('a fee needs a valid amount and due date', function (array $input, string $field) {
    $store = storeDue(null);

    $this->put(route('stores.update', $store), ['name' => 'Rosa', ...$input])->assertSessionHasErrors($field);

    expect($store->fresh()->monthly_fee)->toBeNull();
})->with([
    'no due date' => [['monthly_fee' => 99], 'due_on'],
    'not a day' => [['monthly_fee' => 99, 'due_on' => 'soon'], 'due_on'],
    'zero' => [['monthly_fee' => 0, 'due_on' => '2027-01-26'], 'monthly_fee'],
    'below zero' => [['monthly_fee' => -5, 'due_on' => '2027-01-26'], 'monthly_fee'],
]);

test('the late stores come first', function () {
    storeDue(null, ['name' => 'A free']);
    storeDue('2026-12-26', ['name' => 'B due today']);
    storeDue('2026-11-01', ['name' => 'C paused'])->forceFill(['paused_at' => now()])->save();
    storeDue('2026-12-25', ['name' => 'D due yesterday']);

    $this->get(route('stores.index'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('stores', fn ($stores) => $stores->pluck('is_late', 'name')->all() === [
            'D due yesterday' => true, 'A free' => false, 'B due today' => false, 'C paused' => false,
        ])
        ->where('stores.0.due_on', '2026-12-25'));
});

test('a payment moves the due date by the months paid', function () {
    $store = storeDue('2026-11-30');

    $this->post(route('stores.payments.store', $store), ['months' => 3, 'amount' => '250'])->assertSessionHasNoErrors();

    expect($store->fresh()->due_on->toDateString())->toBe('2027-02-28');
    $this->get(route('stores.show', $store))->assertInertia(fn (Assert $page) => $page
        ->where('store.is_late', false)
        ->has('payments', 1)
        ->where('payments.0.amount', '250.00')
        ->where('payments.0.months', 3)
        ->where('payments.0.due_before', '2026-11-30'));
});

test('a store that pays one of two missed months is still late', function () {
    $store = storeDue('2026-11-01');

    $this->post(route('stores.payments.store', $store), ['months' => 1, 'amount' => 99]);

    expect($store->fresh())->is_late->toBeTrue();
});

test('an invalid payment is not saved', function (array $input, string $field) {
    $store = storeDue('2026-12-01');

    $this->post(route('stores.payments.store', $store), ['months' => 1, 'amount' => 99, ...$input])->assertSessionHasErrors($field);

    $this->assertDatabaseEmpty('store_payments');
    expect($store->fresh()->due_on->toDateString())->toBe('2026-12-01');
})->with([
    'no months' => [['months' => 0], 'months'],
    'too many months' => [['months' => 13], 'months'],
    'half a month' => [['months' => 1.5], 'months'],
    'no amount' => [['amount' => 0], 'amount'],
]);

test('a free store has nothing to pay', function () {
    $this->post(route('stores.payments.store', storeDue(null)), ['months' => 1, 'amount' => 99])->assertForbidden();

    $this->assertDatabaseEmpty('store_payments');
});

test('undoing a payment brings the due date back once', function () {
    $store = storeDue('2027-01-31');
    $this->post(route('stores.payments.store', $store), ['months' => 1, 'amount' => 99]);
    $payment = $store->payments()->sole();
    expect($store->fresh()->due_on->toDateString())->toBe('2027-02-28');

    $this->patch(route('stores.payments.undo', [$store, $payment]));
    $this->patch(route('stores.payments.undo', [$store, $payment]));

    expect($store->fresh()->due_on->toDateString())->toBe('2027-01-31')
        ->and($payment->fresh()->undone_at)->not->toBeNull();
});

test('undoing an older payment only takes its own months back', function () {
    $store = storeDue('2026-12-10');
    $this->post(route('stores.payments.store', $store), ['months' => 2, 'amount' => 198]);
    $this->post(route('stores.payments.store', $store), ['months' => 1, 'amount' => 99]);

    $this->patch(route('stores.payments.undo', [$store, $store->payments()->oldest('id')->first()]));

    expect($store->fresh()->due_on->toDateString())->toBe('2027-01-10');
});

test('a payment is not found under another store', function () {
    $store = storeDue('2026-12-10');
    $this->post(route('stores.payments.store', $store), ['months' => 1, 'amount' => 99]);
    $payment = $store->payments()->sole();

    $this->patch(route('stores.payments.undo', [storeDue('2026-12-10'), $payment]))->assertNotFound();

    expect($payment->fresh()->undone_at)->toBeNull();
});

test('the people of a store can not undo a payment or see the fee', function (string $role) {
    $store = storeDue('2026-12-10');
    $this->post(route('stores.payments.store', $store), ['months' => 1, 'amount' => 99]);
    $payment = $store->payments()->sole();
    $this->actingAs(User::factory()->for($store)->create(['role' => $role]));

    $this->patch(route('stores.payments.undo', [$store, $payment]))->assertForbidden();
    $this->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.store', ['id' => $store->id, 'name' => $store->name, 'type' => 'sari-sari']));

    expect($payment->fresh()->undone_at)->toBeNull();
})->with(['admin', 'staff']);

test('the admin of a late store is warned until it pays', function () {
    $store = storeDue('2026-12-25');
    $owner = auth()->user();
    $admin = User::factory()->admin()->for($store)->create();

    $this->actingAs($admin)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('fee', ['amount' => '99.00', 'due_on' => '2026-12-25', 'is_late' => true]));

    $this->actingAs($owner)->post(route('stores.payments.store', $store), ['months' => 1, 'amount' => 99]);
    $this->actingAs($admin->fresh())->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page->where('fee', null));
});

test('the admin is reminded from 3 days before the due date', function (string $due) {
    $admin = User::factory()->admin()->for(storeDue($due))->create();

    $this->actingAs($admin)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->where('fee', ['amount' => '99.00', 'due_on' => $due, 'is_late' => false]));
})->with(['3 days before' => '2026-12-29', 'on the due date' => '2026-12-26']);

test('nobody else sees a notice about the fee', function (string $role, ?string $due) {
    $user = User::factory()->for(storeDue($due))->create(['role' => $role]);

    $this->actingAs($user)->get(route('dashboard'))->assertOk()->assertInertia(fn (Assert $page) => $page->where('fee', null));
})->with([
    'staff of a late store' => ['staff', '2026-12-25'],
    'staff before the due date' => ['staff', '2026-12-28'],
    'admin 4 days before' => ['admin', '2026-12-30'],
    'admin of a free store' => ['admin', null],
]);
