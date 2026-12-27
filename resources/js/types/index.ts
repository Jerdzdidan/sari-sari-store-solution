import type { Method } from '@inertiajs/core';

export type User = {
    id: number;
    name: string;
    username: string;
    role: 'owner' | 'admin' | 'staff';
    /** The owner has none. Only sent for the person who is logged in. */
    store?: Pick<Store, 'id' | 'name' | 'type'> | null;
};

export type Store = {
    id: number;
    name: string;
    /** A laundry shop has the pages for laundry on top of everything else. */
    type: 'sari-sari' | 'laundry';
    created_at: string;
    users_count: number;
    products_count: number;
    /** In the last 30 days. */
    sales_count: number;
    sales_sum_total: string | number | null;
    /** Laundry they took in, also in the last 30 days. */
    orders_count: number;
    orders_sum_total: string | number | null;
    last_active_at: string | null;
    last_order_at: string | null;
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
    /** Only laundry shops ask for it. */
    mobile: string | null;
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

export type LaundryUnit = 'kilo' | 'load' | 'piece';

export type LaundryPrice = {
    id: number;
    name: string;
    unit: LaundryUnit;
    /** For one kilo, load or piece. */
    price: string;
    /** The kilos they pay for when they bring less. */
    minimum: string;
};

export type LaundryStatus =
    | 'received'
    | 'washing'
    | 'ready'
    | 'claimed'
    | 'cancelled';

export type LaundryItem = {
    id: number;
    name: string;
    unit: LaundryUnit;
    quantity: string;
    amount: string;
};

export type LaundryOrder = {
    id: number;
    /** The claim number, on the stub and the bags. */
    number: number;
    bags: number;
    note: string | null;
    total: string;
    /** Nothing was paid when it is null. */
    paid: string | null;
    status: LaundryStatus;
    due_at: string;
    ready_at: string | null;
    claimed_at: string | null;
    created_at: string;
    customer: Pick<Customer, 'id' | 'name' | 'mobile'>;
    items: LaundryItem[];
};

export type PaidWith = 'cash' | 'gcash';

/** What was paid for one laundry order. */
export type LaundryPayment = {
    id: number;
    amount: string;
    paid_with: PaidWith;
    created_at: string;
    undone_at: string | null;
    user: Pick<User, 'id' | 'name'>;
    /** Left out on the page of the order itself. */
    customer?: Pick<Customer, 'id' | 'name'>;
    /** Null when it was paid on utang. */
    order?: Pick<LaundryOrder, 'id' | 'number'> | null;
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
