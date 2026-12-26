const date = new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
});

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
