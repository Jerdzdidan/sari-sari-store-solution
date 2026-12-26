<?php

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Inertia\Testing\AssertableInertia as Assert;

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page->component('login'));
});

test('the pages the browser kept can not be read after a log out', function () {
    $this->actingAs(User::factory()->create());
    $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => expect($page->toArray())->toHaveKey('encryptHistory', true));

    $this->post(route('logout'));

    $this->get(route('login'))->assertInertia(fn (Assert $page) => expect($page->toArray())->toHaveKey('clearHistory', true));
});

test('guests are redirected to the login page', function (string $route) {
    $response = $this->get(route($route));

    $response->assertRedirect(route('login'));
})->with(['dashboard', 'products.index', 'history', 'staff.index', 'account', 'sales.index', 'sales.create', 'customers.index', 'stores.index', 'paused']);

test('users can authenticate using the login screen', function (string $username) {
    $user = User::factory()->create(['username' => 'nena']);

    $response = $this->post(route('login.store'), [
        'username' => $username,
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($user);
    $response->assertRedirect(route('dashboard', absolute: false));
})->with([
    'as saved' => 'nena',
    'typed with a capital, as phones do' => 'Nena',
]);

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $response = $this->post(route('login.store'), [
        'username' => $user->username,
        'password' => 'wrong-password',
    ]);

    $response->assertSessionHasErrors(['username' => __('auth.failed')]);
    $this->assertGuest();
});

test('removed users can not authenticate', function () {
    $user = User::factory()->create();
    $user->delete();

    $this->post(route('login.store'), [
        'username' => $user->username,
        'password' => 'password',
    ]);

    $this->assertGuest();
});

test('logged in users lose access at once', function (Closure $change) {
    $user = User::factory()->create();
    $this->post(route('login.store'), ['username' => $user->username, 'password' => 'password']);
    $this->get(route('dashboard'))->assertOk();

    $change($user);
    Auth::forgetGuards();

    $this->get(route('dashboard'))->assertRedirect(route('login'));
})->with([
    'when an admin removes them' => [fn (User $user) => $user->delete()],
    'when an admin sets a new password' => [fn (User $user) => $user->update(['password' => 'new-password'])],
]);

test('users can stay logged in after their session ends', function () {
    $user = User::factory()->create();

    $response = $this->post(route('login.store'), ['username' => $user->username, 'password' => 'password', 'remember' => 'on']);

    $response->assertCookie(Auth::guard()->getRecallerName());
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $response->assertRedirect(route('home'));

    $this->assertGuest();
});

test('users are rate limited after five failed logins', function () {
    $user = User::factory()->create();
    foreach (range(1, 5) as $attempt) {
        $this->post(route('login.store'), ['username' => $user->username, 'password' => 'wrong-password']);
    }

    $response = $this->post(route('login.store'), ['username' => $user->username, 'password' => 'password']);

    $response->assertSessionHasErrors('username');
    expect(session('errors')->first('username'))->toStartWith('Too many tries.');
    $this->assertGuest();
});
