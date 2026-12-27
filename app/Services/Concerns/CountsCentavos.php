<?php

namespace App\Services\Concerns;

/** Amounts are compared in whole centavos, because adding up decimals like 0.1 and 0.2 is not exact. */
trait CountsCentavos
{
    private function centavos(string $pesos): int
    {
        return (int) round((float) $pesos * 100);
    }

    private function pesos(int $centavos): string
    {
        return number_format($centavos / 100, 2, '.', '');
    }
}
