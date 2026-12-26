import { clsx } from 'clsx';
import type { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

const pesoFormat = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
});

export function peso(amount: number | string) {
    return pesoFormat.format(Number(amount));
}

/** The production rule in AppServiceProvider. Elsewhere, any 8 characters pass. */
export const passwordHint =
    'At least 12 characters, with capital and small letters, a number and a symbol';
