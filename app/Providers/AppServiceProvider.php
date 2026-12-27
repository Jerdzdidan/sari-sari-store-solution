<?php

namespace App\Providers;

use App\Enums\StoreType;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        Gate::define('owner', fn (User $user): bool => $user->isOwner());
        Gate::define('admin', fn (User $user): bool => $user->isAdmin());
        Gate::define('manage-staff', fn (User $user): bool => $user->isOwner() || $user->isAdmin());
        // The pages of a store, which mean nothing to someone without one.
        Gate::define('work-in-store', fn (User $user): bool => $user->store_id !== null);
        Gate::define('run-laundry', fn (User $user): bool => $user->store?->type === StoreType::Laundry);

        // An account of another store is not found, as if it did not exist.
        Route::bind('staff', fn (string $id): User => User::query()
            ->managedBy(request()->user() ?? abort(404))
            ->findOrFail($id));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        Model::shouldBeStrict(! app()->isProduction());

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
