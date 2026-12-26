<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\StoreRequest;
use App\Models\Store;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The pages of the owner: every store in the system and how busy it is.
 */
class StoreController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('stores/index', [
            'stores' => $this->withActivity()->orderBy('name')->orderBy('id')->get(),
        ]);
    }

    public function store(StoreRequest $request): RedirectResponse
    {
        $store = DB::transaction(function () use ($request): Store {
            $store = Store::create($request->safe()->only('name'));

            $admin = new User([
                'name' => $request->validated('admin_name'),
                ...$request->safe()->only('username', 'password'),
            ]);
            $admin->role = Role::Admin;
            $admin->store_id = $store->id;
            $admin->save();

            return $store;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$store->name} added"]);

        return to_route('stores.show', $store);
    }

    public function show(Store $store): Response
    {
        return Inertia::render('stores/show', [
            'store' => $this->withActivity()->findOrFail($store->id),
            'staff' => $store->users()->orderBy('name')->orderBy('id')->get(),
        ]);
    }

    public function update(StoreRequest $request, Store $store): RedirectResponse
    {
        $store->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Store saved']);

        return back();
    }

    /**
     * @return Builder<Store>
     */
    private function withActivity(): Builder
    {
        return Store::query()
            ->withCount([
                'users',
                'products' => fn (Builder $query) => $query->where('is_active', true),
                'sales' => $lately = fn (Builder $query) => $query
                    ->whereNull('cancelled_at')
                    ->where('created_at', '>=', today()->subDays(29)),
            ])
            ->withSum(['sales' => $lately], 'total')
            ->withMax('movements as last_active_at', 'created_at');
    }
}
