<?php

use App\Models\Customer;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Services\SaleService;
use Inertia\Testing\AssertableInertia as Assert;

test('the list shows who owes the most first', function () {
    $staff = User::factory()->create();
    $product = Product::factory()->create(['price' => 10, 'stock' => 100]);
    $sales = app(SaleService::class);
    $this->actingAs($staff);
    $rosa = Customer::create(['name' => 'Rosa', 'opening_balance' => 100.50]);
    $ben = Customer::create(['name' => 'Ben']);
    $sales->record($staff, [$product->id => 2], $rosa);
    $sales->cancel($sales->record($staff, [$product->id => 9], $rosa), $staff);
    $sales->pay($rosa, $staff, '30.25');
    $sales->record($staff, [$product->id => 20], $ben);

    $this->get(route('customers.index'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('customers/index')
        ->where('customers.0.name', 'Ben')
        ->where('customers.0.balance', '200.00')
        ->where('customers.1.balance', '90.25'));
    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page->where('owed', 290.25));
    $this->get(route('customers.show', $rosa))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('customers/show')
        ->where('customer.balance', '90.25')
        ->has('entries', 3));
});

test('staff can add a customer with the utang from the notebook', function () {
    $this->actingAs(User::factory()->create());

    $this->post(route('customers.store'), ['name' => 'Rosa', 'opening_balance' => '85.50'])->assertSessionHasNoErrors();
    $this->post(route('customers.store'), ['name' => 'Ben', 'opening_balance' => ''])->assertSessionHasNoErrors();
    $this->post(route('customers.store'), ['name' => 'Rosa'])->assertSessionHasErrors('name');
    $this->post(route('customers.store'), ['name' => 'Ana', 'opening_balance' => '-5'])->assertSessionHasErrors('opening_balance');

    expect(Customer::query()->withBalance()->orderBy('id')->pluck('balance', 'name')->all())->toEqual(['Rosa' => 85.5, 'Ben' => 0]);
});

test('only an admin can change what a customer owed at the start', function () {
    $this->actingAs(User::factory()->create());
    $customer = Customer::create(['name' => 'Rosa', 'opening_balance' => 100]);

    $this->put(route('customers.update', $customer), ['name' => 'Rosa', 'opening_balance' => 0])->assertForbidden();
    expect($customer->fresh()->opening_balance)->toBe('100.00');

    $this->actingAs(User::factory()->admin()->create())
        ->put(route('customers.update', $customer), ['name' => 'Rosa Cruz', 'opening_balance' => 10])
        ->assertSessionHasNoErrors();
    expect($customer->fresh())->name->toBe('Rosa Cruz')->opening_balance->toBe('10.00');
});

test('a payment lowers the utang and can be undone once', function () {
    $staff = User::factory()->create();
    $this->actingAs($staff);
    $customer = Customer::create(['name' => 'Rosa', 'opening_balance' => 50.30]);
    $balance = fn () => Customer::query()->withBalance()->sole()->balance;

    $this->post(route('customers.payments.store', $customer), ['amount' => '50.30'])->assertSessionHasNoErrors();
    expect($balance())->toBe('0.00');

    $this->patch(route('payments.undo', Payment::sole()))->assertSessionHasNoErrors();
    $this->patch(route('payments.undo', Payment::sole()))->assertSessionHasNoErrors();
    expect($balance())->toBe('50.30');
});

test('a payment that can not be right is not saved', function (string $amount) {
    $this->actingAs(User::factory()->create());
    $customer = Customer::create(['name' => 'Rosa', 'opening_balance' => 50]);

    $this->post(route('customers.payments.store', $customer), ['amount' => $amount])->assertSessionHasErrors('amount');

    $this->assertDatabaseEmpty('payments');
})->with(['nothing' => '', 'zero' => '0', 'negative' => '-10', 'more than they owe' => '50.01', 'text' => 'lahat']);

test('staff can not undo a payment that someone else took', function () {
    $this->actingAs(User::factory()->create());
    $customer = Customer::create(['name' => 'Rosa', 'opening_balance' => 50]);
    $payment = app(SaleService::class)->pay($customer, User::factory()->create(), '20');

    $this->patch(route('payments.undo', $payment))->assertForbidden();

    expect($payment->fresh()->undone_at)->toBeNull();
});
