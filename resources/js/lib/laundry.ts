import type {
    LaundryItem,
    LaundryOrder,
    LaundryPrice,
    LaundryStatus,
} from '@/types';

/** The steps of an order while it is in the shop. */
export const steps = ['received', 'washing', 'ready'] as const;

export type Step = (typeof steps)[number];

export const statusNames: Record<LaundryStatus, string> = {
    received: 'Waiting',
    washing: 'Washing',
    ready: 'Ready',
    claimed: 'Claimed',
    cancelled: 'Cancelled',
};

/** Centavos, or hundredths of a kilo. Whole numbers, because adding decimals is not exact. */
const hundredths = (value: number | string) => Math.round(Number(value) * 100);

/** In centavos. The same sum as LaundryService, which has the last word. */
export function lineCost(price: LaundryPrice, quantity: string) {
    const charged = Math.max(hundredths(quantity), hundredths(price.minimum));

    return Math.floor((charged * hundredths(price.price) + 50) / 100);
}

/** In pesos. */
export const unpaid = ({ total, paid }: LaundryOrder) =>
    (hundredths(total) - hundredths(paid ?? 0)) / 100;

/** "9.3 kg Wash dry fold" or "2 × Comforter". */
export const itemText = ({
    name,
    unit,
    quantity,
}: Pick<LaundryItem, 'name' | 'unit' | 'quantity'>) =>
    // The number and what it counts stay on one line.
    `${Number(quantity)}\u00a0${unit === 'kilo' ? 'kg' : '×'} ${name}`;

export const bagsText = ({ bags }: LaundryOrder) =>
    bags === 1 ? '1 bag' : `${bags} bags`;

export const isLate = ({ status, due_at }: LaundryOrder) =>
    (status === 'received' || status === 'washing') &&
    new Date(due_at) < new Date();

const time = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
});
const day = new Intl.DateTimeFormat('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
});

/** "tomorrow, 5:00 PM" or "Fri, Dec 18, 5:00 PM". */
export function when(at: string) {
    const date = new Date(at);
    const midnight = new Date(date).setHours(0, 0, 0, 0);
    const daysAway = Math.round(
        (midnight - new Date().setHours(0, 0, 0, 0)) / 86_400_000,
    );
    const near: Partial<Record<number, string>> = {
        [-1]: 'yesterday',
        0: 'today',
        1: 'tomorrow',
    };

    return `${near[daysAway] ?? day.format(date)}, ${time.format(date)}`;
}

/**
 * Opens the texting app of the phone, with the message already written.
 * It has no link, because Globe blocks texts with one, and "P", because ₱ makes a text cost double.
 */
export function readyText(order: LaundryOrder, shop: string) {
    const left = unpaid(order);
    const body = [
        `Hi ${order.customer.name}, ready na po ang labada ninyo sa ${shop}.`,
        `Claim no. ${order.number}.`,
        left > 0 && `Babayaran: P${left.toFixed(2)}.`,
        'Salamat po.',
    ]
        .filter(Boolean)
        .join(' ');

    // Android reads the part after "?" and an iPhone the part after "&".
    return `sms:${order.customer.mobile}?&body=${encodeURIComponent(body)}`;
}
