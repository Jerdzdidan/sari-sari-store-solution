// A day is text like "2026-12-26". Counting in UTC keeps it the same day in every time zone.
const at = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(day: string, count: number) {
    const date = at(day);
    date.setUTCDate(date.getUTCDate() + count);

    return toDay(date);
}

/** January 31 and one month is February 28, not March 3. */
export function addMonths(day: string, count: number) {
    const date = at(day);
    const wanted = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() + count, 1);

    return addDays(toDay(date), Math.min(wanted, daysInMonth(toDay(date))) - 1);
}

export function daysInMonth(day: string) {
    const date = at(day);

    return new Date(
        Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
    ).getUTCDate();
}

/** 0 is Sunday. */
export function weekday(day: string) {
    return at(day).getUTCDay();
}

export function formatDay(day: string, options: Intl.DateTimeFormatOptions) {
    return at(day).toLocaleDateString('en-PH', { ...options, timeZone: 'UTC' });
}
