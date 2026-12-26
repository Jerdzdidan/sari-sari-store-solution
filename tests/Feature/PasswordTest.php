<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

test('users can open their account page', function () {
    $response = $this->actingAs(User::factory()->create())->get(route('account'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page->component('account'));
});

test('users can change their own password', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->from(route('account'))->put(route('password.update'), [
        'current_password' => 'password',
        'password' => 'bagong-password',
    ]);

    $response->assertRedirect(route('account'))->assertSessionHasNoErrors();
    expect(Hash::check('bagong-password', $user->fresh()->password))->toBeTrue();
});

test('the password stays the same when the request is invalid', function (string $current, string $new, string $field) {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->put(route('password.update'), [
        'current_password' => $current,
        'password' => $new,
    ]);

    $response->assertSessionHasErrors($field);
    expect(Hash::check('password', $user->fresh()->password))->toBeTrue();
})->with([
    'wrong current password' => ['wrong-password', 'bagong-password', 'current_password'],
    'short new password' => ['password', '1234567', 'password'],
]);
