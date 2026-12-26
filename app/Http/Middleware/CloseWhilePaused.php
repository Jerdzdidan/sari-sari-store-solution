<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Keeps the accounts of a paused store on the page that says so, until the owner resumes it. */
class CloseWhilePaused
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $isPaused = $request->user()?->store?->paused_at !== null;

        // An open store has no use for the paused page, for example on a refresh after it was resumed.
        if ($isPaused === $request->routeIs('paused')) {
            return $next($request);
        }

        abort_if($isPaused && $request->expectsJson(), 403);

        return to_route($isPaused ? 'paused' : 'dashboard');
    }
}
