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
    public function index(Request $request): Response
    {
        return Inertia::render('staff/index', [
            'staff' => User::query()->managedBy($request->user())->orderBy('name')->orderBy('id')->get(),
        ]);
    }

    public function store(StaffRequest $request): RedirectResponse
    {
        $staff = new User;
        $staff->store_id = $request->validated('store_id', $request->user()->store_id);

        return $this->save($request, $staff);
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

        return $this->toAccounts($request, $staff);
    }

    private function save(StaffRequest $request, User $staff): RedirectResponse
    {
        $staff->fill($request->safe()->except('role', 'store_id'));
        $staff->role = $request->validated('role', $staff->role);
        $staff->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Account saved')]);

        return $this->toAccounts($request, $staff);
    }

    private function toAccounts(Request $request, User $staff): RedirectResponse
    {
        return $request->user()->isOwner()
            ? to_route('stores.show', $staff->store_id)
            : to_route('staff.index');
    }
}
