<?php

namespace App\Http\Controllers;

use App\Http\Requests\PasswordRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class PasswordController extends Controller
{
    public function update(PasswordRequest $request): RedirectResponse
    {
        $request->user()->update($request->safe()->only('password'));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Password changed')]);

        return back();
    }
}
