<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

function staffInput(array $changes = []): array
{
    return [
        'name' => 'Jun Santos',
        'username' => 'jun',
        'role' => 'staff',
        'password' => 'tindahan-2026',
        ...$changes,
    ];
}

test('an admin sees the accounts without their passwords', function () {
    $admin = User::factory()->admin()->create();

    $response = $this->actingAs($admin)->get(route('staff.index'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('staff/index')
        ->has('staff', 1)
        ->where('staff.0.username', $admin->username)
        ->missing('staff.0.password'));
});

test('an admin can add an account', function (string $role) {
    $response = $this->actingAs(User::factory()->admin()->create())
        ->post(route('staff.store'), staffInput(['username' => 'Jun', 'role' => $role]));

    $response->assertRedirect(route('staff.index'))->assertSessionHasNoErrors();
    $user = User::firstWhere('username', 'jun');
    expect($user->role)->toBe(Role::from($role))
        ->and(Hash::check('tindahan-2026', $user->password))->toBeTrue();
})->with(['staff', 'admin']);

test('invalid accounts are not saved', function (string $field, string $value) {
    User::factory()->create(['username' => 'taken'])->delete();

    $response = $this->actingAs(User::factory()->admin()->create())
        ->post(route('staff.store'), staffInput([$field => $value]));

    $response->assertSessionHasErrors($field);
    expect(User::firstWhere('name', 'Jun Santos'))->toBeNull();
    $this->assertDatabaseCount('users', 2);
})->with([
    'no name' => ['name', ''],
    'a username with a space' => ['username', 'jun santos'],
    'the username of a removed account' => ['username', 'Taken'],
    'an unknown role' => ['role', 'owner'],
    'no password' => ['password', ''],
    'a short password' => ['password', '1234567'],
]);

test('editing an account keeps the password unless a new one is typed', function (string $typed, string $works) {
    $staff = User::factory()->create(['username' => 'jun']);

    $response = $this->actingAs(User::factory()->admin()->create())
        ->put(route('staff.update', $staff), staffInput(['name' => 'Jun Reyes', 'role' => 'admin', 'password' => $typed]));

    $response->assertRedirect(route('staff.index'))->assertSessionHasNoErrors();
    $staff->refresh();
    expect($staff)->name->toBe('Jun Reyes')->role->toBe(Role::Admin)
        ->and(Hash::check($works, $staff->password))->toBeTrue();
})->with([
    'blank' => ['', 'password'],
    'new' => ['bagong-password', 'bagong-password'],
]);

test('an admin can remove an account', function () {
    $staff = User::factory()->create();

    $response = $this->actingAs(User::factory()->admin()->create())->delete(route('staff.destroy', $staff));

    $response->assertRedirect(route('staff.index'));
    $this->assertSoftDeleted($staff);
});

test('admins can not lock themselves out', function () {
    $admin = User::factory()->admin()->create();
    $this->actingAs($admin);

    $this->put(route('staff.update', $admin), staffInput(['role' => 'staff', 'password' => '']))->assertSessionHasNoErrors();
    $this->delete(route('staff.destroy', $admin))->assertForbidden();

    expect($admin->fresh())->name->toBe('Jun Santos')->role->toBe(Role::Admin)->deleted_at->toBeNull();
});

test('staff can not manage accounts', function (string $method, string $route) {
    $staff = User::factory()->create(['name' => 'Jun Santos']);

    $response = $this->actingAs($staff)
        ->call($method, route($route, $staff), staffInput(['name' => 'Boss', 'role' => 'admin']));

    $response->assertForbidden();
    expect(User::sole())->name->toBe('Jun Santos')->role->toBe(Role::Staff);
})->with([
    ['GET', 'staff.index'],
    ['POST', 'staff.store'],
    ['PUT', 'staff.update'],
    ['DELETE', 'staff.destroy'],
]);
