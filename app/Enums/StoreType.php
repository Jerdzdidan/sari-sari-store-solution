<?php

namespace App\Enums;

enum StoreType: string
{
    case SariSari = 'sari-sari';
    /** Has everything of a sari-sari store, and the pages for laundry on top. */
    case Laundry = 'laundry';
}
