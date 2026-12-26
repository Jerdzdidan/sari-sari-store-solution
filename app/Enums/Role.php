<?php

namespace App\Enums;

enum Role: string
{
    /** Runs the whole system: adds stores and their accounts, but belongs to none. */
    case Owner = 'owner';
    case Admin = 'admin';
    case Staff = 'staff';
}
