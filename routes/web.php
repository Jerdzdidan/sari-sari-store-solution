<?php

use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\PasswordController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\StockMovementController;
use App\Http\Controllers\StoreController;
use Illuminate\Support\Facades\Route;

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

Route::inertia('login', 'login')->middleware('guest')->name('login');

Route::middleware('auth')->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::inertia('account', 'account')->name('account');
    Route::put('account/password', [PasswordController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('password.update');

    Route::resource('stores', StoreController::class)
        ->only(['index', 'store', 'show', 'update'])
        ->middleware('can:owner');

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
    });
});
