import { formatDay } from '@/lib/days';
import type { Store } from '@/types';

const date = new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
});

export const longDate = (at: string) => date.format(new Date(at));

export const pausedSince = (at: string) => `Paused since ${longDate(at)}`;

export const longDay = (day: string) => formatDay(day, { dateStyle: 'long' });

/** For a store with a monthly fee. */
export const dueDate = ({ due_on, is_late }: Store) =>
    `${is_late ? 'Late, due' : 'Due'} ${due_on ? longDay(due_on) : ''}`;

/** Tells the owner if a store still uses the app. Every sale and stock change counts. */
export function lastActive(at: string | null) {
    if (!at) {
        return 'Not used yet';
    }

    const day = date.format(new Date(at));

    return day === date.format(new Date())
        ? 'Active today'
        : `Last used ${day}`;
}
