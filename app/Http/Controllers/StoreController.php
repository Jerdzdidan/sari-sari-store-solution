<?php

namespace App\Http\Controllers;

use App\Enums\LaundryStatus;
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
            // The late ones first, because the owner has to do something about them.
            'stores' => $this->withActivity()->orderBy('name')->orderBy('id')->get()
                ->append('is_late')
                ->sortByDesc('is_late')
                ->values(),
            'today' => today()->toDateString(),
        ]);
    }

    public function store(StoreRequest $request): RedirectResponse
    {
        $store = DB::transaction(function () use ($request): Store {
            $store = Store::create($request->safe()->only('name', 'type', 'monthly_fee', 'due_on'));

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
            'store' => $this->withActivity()->findOrFail($store->id)->append('is_late'),
            'staff' => $store->users()->orderBy('name')->orderBy('id')->get(),
            // shortcut: only the newest 100 payments, page them when a store has more.
            'payments' => $store->payments()->latest('id')->limit(100)->get(),
            'today' => today()->toDateString(),
        ]);
    }

    public function update(StoreRequest $request, Store $store): RedirectResponse
    {
        $store->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Store saved']);

        return back();
    }

    public function pause(Store $store): RedirectResponse
    {
        // A second tap keeps the first date.
        $store->paused_at ??= now();
        $store->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$store->name} paused"]);

        return back();
    }

    public function resume(Store $store): RedirectResponse
    {
        $store->paused_at = null;
        $store->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$store->name} is open again"]);

        return back();
    }

    /**
     * @return Builder<Store>
     */
    private function withActivity(): Builder
    {
        $since = today()->subDays(29);
        $lately = [
            'sales' => fn (Builder $query) => $query->whereNull('cancelled_at')->where('created_at', '>=', $since),
            'orders' => fn (Builder $query) => $query->whereNot('status', LaundryStatus::Cancelled)->where('created_at', '>=', $since),
        ];

        return Store::query()
            ->withCount(['users', 'products' => fn (Builder $query) => $query->where('is_active', true), ...$lately])
            ->withSum($lately, 'total')
            ->withMax('movements as last_active_at', 'created_at')
            ->withMax('orders as last_order_at', 'updated_at');
    }
}
