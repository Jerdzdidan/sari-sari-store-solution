import { formatDay } from '@/lib/days';
import type { Store } from '@/types';

const date = new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
});

export const longDate = (at: string) => date.format(new Date(at));

export const typeName = ({ type }: Pick<Store, 'type'>) =>
    type === 'laundry' ? 'Laundry shop' : 'Sari-sari store';

export const pausedSince = (at: string) => `Paused since ${longDate(at)}`;

export const longDay = (day: string) => formatDay(day, { dateStyle: 'long' });

/** For a store with a monthly fee. */
export const dueDate = ({ due_on, is_late }: Store) =>
    `${is_late ? 'Late, due' : 'Due'} ${due_on ? longDay(due_on) : ''}`;

/** Tells the owner if a store still uses the app. Every sale, stock change and laundry order counts. */
export function lastActive({ last_active_at, last_order_at }: Store) {
    // Both are written the same way, so the later one is also last in the alphabet.
    const at = [last_active_at ?? '', last_order_at ?? ''].sort()[1];

    if (!at) {
        return 'Not used yet';
    }

    const day = date.format(new Date(at));

    return day === date.format(new Date())
        ? 'Active today'
        : `Last used ${day}`;
}
