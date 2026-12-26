<?php

namespace App\Http\Controllers;

use App\Http\Requests\StaffRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('staff/index', [
            'staff' => User::query()->orderBy('name')->orderBy('id')->get(),
        ]);
    }

    public function store(StaffRequest $request): RedirectResponse
    {
        return $this->save($request, new User);
    }

    public function update(StaffRequest $request, User $staff): RedirectResponse
    {
        return $this->save($request, $staff);
    }

    public function destroy(Request $request, User $staff): RedirectResponse
    {
        abort_if($staff->is($request->user()), 403);

        $staff->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account removed')]);

        return to_route('staff.index');
    }

    private function save(StaffRequest $request, User $staff): RedirectResponse
    {
        $staff->fill($request->safe()->except('role'));
        $staff->role = $request->validated('role', $staff->role);
        $staff->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account saved')]);

        return to_route('staff.index');
    }
}
