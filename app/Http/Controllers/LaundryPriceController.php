<?php

namespace App\Http\Controllers;

use App\Http\Requests\LaundryPriceRequest;
use App\Models\LaundryPrice;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class LaundryPriceController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('laundry/prices', [
            // In the order they were added, so the admin decides what comes first.
            'prices' => LaundryPrice::query()->orderBy('id')->get(),
        ]);
    }

    public function store(LaundryPriceRequest $request): RedirectResponse
    {
        $price = LaundryPrice::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$price->name} added"]);

        return back();
    }

    public function update(LaundryPriceRequest $request, LaundryPrice $price): RedirectResponse
    {
        $price->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Price saved']);

        return back();
    }

    /**
     * Really deleted. The orders have their own copy.
     */
    public function destroy(LaundryPrice $price): RedirectResponse
    {
        $price->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$price->name} deleted"]);

        return back();
    }
}
