import type { Method } from '@inertiajs/core';

export type User = {
    id: number;
    name: string;
    username: string;
    role: 'admin' | 'staff';
};

export type Product = {
    id: number;
    name: string;
    sku: string | null;
    /** Only sent to an admin. */
    cost?: string;
    price: string;
    stock: number;
    reorder_level: number;
    is_active: boolean;
};

export type MovementType = 'in' | 'out' | 'adjust';

export type Movement = {
    id: number;
    type: MovementType;
    quantity_change: number;
    stock_after: number;
    reason: string | null;
    created_at: string;
    undone_at: string | null;
    user: Pick<User, 'id' | 'name'>;
    product?: Pick<Product, 'id' | 'name'>;
};

export type Paginated<T> = {
    data: T[];
    total: number;
};

export type FlashToast = {
    type: 'success' | 'info' | 'warning' | 'error';
    message: string;
    action?: { label: string; method: Method; url: string };
};

/** What a page needs to load again after a change. */
export type ReloadOptions = { only: string[]; reset?: string[] };
