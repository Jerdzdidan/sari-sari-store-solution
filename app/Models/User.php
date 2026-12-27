<?php

namespace App\Models;

use App\Enums\Role;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Support\Carbon;

/**
 * Role and store are not fillable on purpose: a request can never make someone an admin by accident.
 * Removed staff are soft deleted, so they cannot log in but the history keeps their name.
 *
 * @property int $id
 * @property int|null $store_id
 * @property string $name
 * @property string $username
 * @property string $password
 * @property Role $role
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 */
#[Fillable(['name', 'username', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, SoftDeletes;

    public function isAdmin(): bool
    {
        return $this->role === Role::Admin;
    }

    public function isOwner(): bool
    {
        return $this->role === Role::Owner;
    }

    /**
     * The monthly fee, from 3 days before it is due. Staff do not pay it, so they do not see it.
     *
     * @return array{amount: string|null, due_on: string, is_late: bool}|null
     */
    public function feeNotice(): ?array
    {
        $store = $this->store;

        return $this->isAdmin() && $store?->due_on?->lte(today()->addDays(3))
            ? ['amount' => $store->monthly_fee, 'due_on' => $store->due_on->toDateString(), 'is_late' => $store->is_late]
            : null;
    }

    /**
     * @return BelongsTo<Store, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    /**
     * The accounts this person looks after: the owner those of every store, an admin those of their own.
     *
     * @param  Builder<User>  $query
     */
    #[Scope]
    protected function managedBy(Builder $query, User $user): void
    {
        $user->isOwner()
            ? $query->whereNotNull('store_id')
            : $query->whereNotNull('store_id')->where('store_id', $user->store_id);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'role' => Role::class,
        ];
    }
}
