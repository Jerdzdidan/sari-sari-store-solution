import { createInertiaApp, router } from '@inertiajs/react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import AppLayout from '@/layouts/app-layout';

const appName = import.meta.env.VITE_APP_NAME;

// The server may have saved it, but a form that is still open can not be saved twice.
router.on('networkError', () => {
    toast.error('No signal. Try again when you are back online');

    return false;
});

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) =>
        name === 'login' || name === 'paused' ? null : AppLayout,
    strictMode: true,
    withApp(app) {
        return (
            <>
                {app}
                <Toaster />
            </>
        );
    },
    progress: {
        color: '#0f5c4a',
    },
});
