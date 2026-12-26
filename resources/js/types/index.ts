import type { Method } from '@inertiajs/core';

export type User = {
    id: number;
    name: string;
    username: string;
    role: 'owner' | 'admin' | 'staff';
    /** The owner has none. Only sent for the person who is logged in. */
    store?: Pick<Store, 'id' | 'name'> | null;
};

export type Store = {
    id: number;
    name: string;
    created_at: string;
    users_count: number;
    products_count: number;
    /** In the last 30 days. */
    sales_count: number;
    sales_sum_total: string | number | null;
    last_active_at: string | null;
    paused_at: string | null;
    /** Without one the store is free, and nothing is due. */
    monthly_fee: string | null;
    /** A day like "2026-12-26". */
    due_on: string | null;
    is_late: boolean;
};

/** What a store paid the owner. */
export type StorePayment = {
    id: number;
    amount: string;
    months: number;
    due_before: string;
    created_at: string;
    undone_at: string | null;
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

export type Customer = {
    id: number;
    name: string;
    opening_balance: string;
    /** What they owe now. Below zero when they paid too much. */
    balance: string;
};

export type Sale = {
    id: number;
    total: string;
    created_at: string;
    cancelled_at: string | null;
    user: Pick<User, 'id' | 'name'>;
    /** Without a customer it was paid in cash. */
    customer: Pick<Customer, 'id' | 'name'> | null;
    items: {
        id: number;
        quantity: number;
        price: string;
        product: Pick<Product, 'id' | 'name'>;
    }[];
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
