import { router } from '@inertiajs/react';
import type { ChangeEvent } from 'react';
import { useEffect, useRef } from 'react';

/** Asks the server while someone types, after a short wait. Put what it returns on the search field. */
export function useSearch(search: (text: string) => void) {
    const timer = useRef<number>(undefined);

    // A search still waiting would cancel the page you just opened, so drop it.
    useEffect(() => {
        const cancel = () => window.clearTimeout(timer.current);
        const stopListening = router.on('start', cancel);

        return () => {
            stopListening();
            cancel();
        };
    }, []);

    return ({ target }: ChangeEvent<HTMLInputElement>) => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => search(target.value), 250);
    };
}
