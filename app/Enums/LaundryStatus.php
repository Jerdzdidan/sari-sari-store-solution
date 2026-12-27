<?php

namespace App\Enums;

enum LaundryStatus: string
{
    /** While the laundry is in the shop. */
    public const array OPEN = [self::Received, self::Washing, self::Ready];

    case Received = 'received';
    case Washing = 'washing';
    case Ready = 'ready';
    case Claimed = 'claimed';
    case Cancelled = 'cancelled';
}
