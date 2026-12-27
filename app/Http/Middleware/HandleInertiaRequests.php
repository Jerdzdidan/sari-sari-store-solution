<?php

namespace App\Http\Middleware;

use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        // The whole store, because CloseWhilePaused reads this same one.
        $user = $request->user()?->loadMissing('store');
        // Its people do not see the fee or the due date.
        $user?->store?->setVisible(['id', 'name', 'type']);

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
            ],
            'restockCount' => fn () => $request->user()
                ? Product::query()->active()->needsRestock()->count()
                : 0,
            'sidebarOpen' => $request->cookie('sidebar') !== 'closed',
        ];
    }
}
