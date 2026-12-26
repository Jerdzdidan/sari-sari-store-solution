<?php

namespace App\Http\Controllers;

use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

abstract class Controller
{
    /**
     * Save something only once. A phone that lost the signal before the answer came sends
     * the same request code again, and then gets the first record back.
     *
     * @template T of Model
     *
     * @param  class-string<T>  $model
     * @param  string  $field  Where the error shows when the same code comes with something else in it.
     * @param  Closure(): T  $save
     * @param  Closure(T): bool  $isSame
     * @return T
     *
     * @throws ValidationException
     */
    protected function once(Request $request, string $model, string $field, Closure $save, Closure $isSame): Model
    {
        // Not required, so a page that was open during an update can still save.
        $code = $request->validate(['request_code' => ['nullable', 'string', 'alpha_num:ascii', 'max:64']])['request_code'] ?? null;
        $find = fn (): ?Model => $code === null ? null : $model::query()->where('request_code', $code)->first();
        $first = $find();

        if ($first === null) {
            try {
                return DB::transaction(function () use ($save, $code): Model {
                    $record = $save();
                    $record->setAttribute('request_code', $code)->save();

                    return $record;
                }, attempts: 3);
            } catch (UniqueConstraintViolationException $exception) {
                // The same code came twice at the same moment, and the other one was first.
                $first = $find() ?? throw $exception;
            }
        }

        if (! $isSame($first)) {
            throw ValidationException::withMessages([
                $field => 'This was already saved, but not with the same details. Check what was saved first.',
            ]);
        }

        return $first;
    }
}
