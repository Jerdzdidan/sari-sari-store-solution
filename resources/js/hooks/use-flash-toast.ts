import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import type { FlashToast } from '@/types';

export function useFlashToast(): void {
    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const data = flash?.toast as FlashToast | undefined;

            if (!data) {
                return;
            }

            const { action } = data;

            toast[data.type](data.message, {
                // Longer than usual, so there is time to reach Undo.
                duration: action && 8000,
                action: action && {
                    label: action.label,
                    onClick: () =>
                        router.visit(action.url, {
                            method: action.method,
                            // An undo keeps the page, with the cart or the text already on it.
                            preserveScroll: action.method !== 'get',
                            preserveState: action.method !== 'get',
                            onError: (errors) => {
                                toast.error(Object.values(errors)[0]);
                            },
                        }),
                },
            });
        });
    }, []);
}
