<?php

use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LaundryController;
use App\Http\Controllers\LaundryPriceController;
use App\Http\Controllers\PasswordController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\StockMovementController;
use App\Http\Controllers\StoreController;
use App\Http\Controllers\StorePaymentController;
use App\Http\Middleware\CloseWhilePaused;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::redirect('/', '/dashboard')->name('home');

// Lets a phone install the app, under the shop's own APP_NAME.
Route::get('manifest.webmanifest', fn () => response()->json([
    'name' => config('app.name'),
    'short_name' => config('app.name'),
    'start_url' => '/dashboard',
    'display' => 'standalone',
    'background_color' => '#0f5c4a',
    'theme_color' => '#0f5c4a',
    'icons' => [
        ['src' => '/icon-192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any maskable'],
        ['src' => '/icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any maskable'],
    ],
], headers: ['Content-Type' => 'application/manifest+json']))->name('manifest');

// Everyone who logs out or loses access comes here, so the pages the browser kept for Back can not be read again.
Route::get('login', function () {
    Inertia::clearHistory();

    return Inertia::render('login');
})->middleware('guest')->name('login');

Route::middleware(['auth', CloseWhilePaused::class])->group(function () {
    Route::inertia('paused', 'paused')->name('paused');
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::inertia('account', 'account')->name('account');
    Route::put('account/password', [PasswordController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('password.update');

    Route::resource('stores', StoreController::class)
        ->only(['index', 'store', 'show', 'update'])
        ->middleware('can:owner');
    Route::patch('stores/{store}/pause', [StoreController::class, 'pause'])->middleware('can:owner')->name('stores.pause');
    Route::patch('stores/{store}/resume', [StoreController::class, 'resume'])->middleware('can:owner')->name('stores.resume');
    Route::post('stores/{store}/payments', [StorePaymentController::class, 'store'])->middleware('can:owner')->name('stores.payments.store');
    Route::patch('stores/{store}/payments/{payment}/undo', [StorePaymentController::class, 'undo'])
        ->scopeBindings()
        ->middleware('can:owner')
        ->name('stores.payments.undo');

    // The owner manages the accounts of a store from the page of that store.
    Route::get('staff', [StaffController::class, 'index'])->middleware('can:admin')->name('staff.index');
    Route::resource('staff', StaffController::class)
        ->only(['store', 'update', 'destroy'])
        ->middleware('can:manage-staff');

    Route::middleware('can:work-in-store')->group(function () {
        Route::get('history', [StockMovementController::class, 'index'])->name('history');

        Route::middleware('can:admin')->group(function () {
            Route::resource('products', ProductController::class)->only(['store', 'update', 'destroy']);
            Route::patch('products/{product}/restore', [ProductController::class, 'restore'])->name('products.restore');
            Route::put('customers/{customer}', [CustomerController::class, 'update'])->name('customers.update');
        });

        // Above "products/{product}", so "search" is not read as a product id.
        Route::get('products/search', [ProductController::class, 'search'])->name('products.search');
        Route::resource('products', ProductController::class)->only(['index', 'show']);
        Route::resource('products.movements', StockMovementController::class)->only('store');
        Route::patch('movements/{movement}/undo', [StockMovementController::class, 'undo'])->name('movements.undo');

        Route::resource('sales', SaleController::class)->only(['index', 'create', 'store']);
        Route::patch('sales/{sale}/cancel', [SaleController::class, 'cancel'])->name('sales.cancel');

        Route::resource('customers', CustomerController::class)->only(['index', 'store', 'show']);
        Route::resource('customers.payments', PaymentController::class)->only('store');
        Route::patch('payments/{payment}/undo', [PaymentController::class, 'undo'])->name('payments.undo');

        Route::middleware('can:run-laundry')->group(function () {
            // Above "laundry/{order}", so "prices" is not read as an order.
            Route::resource('laundry/prices', LaundryPriceController::class)
                ->only(['index', 'store', 'update', 'destroy'])
                ->names('laundry.prices')
                ->middleware('can:admin');
            Route::get('laundry/claimed', [LaundryController::class, 'claimed'])->name('laundry.claimed');
            Route::resource('laundry', LaundryController::class)
                ->parameters(['laundry' => 'order'])
                ->only(['index', 'create', 'store', 'show', 'update']);
            Route::post('laundry/{order}/payments', [LaundryController::class, 'pay'])->name('laundry.pay');
            Route::post('laundry/{order}/claim', [LaundryController::class, 'claim'])->name('laundry.claim');
            Route::patch('laundry/{order}/unclaim', [LaundryController::class, 'unclaim'])->name('laundry.unclaim');
            Route::patch('laundry/{order}/cancel', [LaundryController::class, 'cancel'])->name('laundry.cancel');
        });
    });
});
