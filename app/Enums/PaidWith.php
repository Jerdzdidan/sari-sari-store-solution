<?php

namespace App\Enums;

enum PaidWith: string
{
    case Cash = 'cash';
    /** Goes to the phone of the shop, so it is never in the cash box. */
    case Gcash = 'gcash';
}
