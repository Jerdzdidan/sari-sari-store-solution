<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** A Philippine mobile number. One digit too few, and the text that laundry is ready never arrives. */
class MobileNumber implements ValidationRule
{
    /**
     * @param  Closure(string): mixed  $fail
     */
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match('/^(\+63|0)[\s-]?9\d{2}[\s-]?\d{3}[\s-]?\d{4}$/', $value)) {
            $fail('Use a mobile number like 0917 123 4567.');
        }
    }
}
