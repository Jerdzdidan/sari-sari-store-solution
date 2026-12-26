import type { User } from '@/types';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: { user: User };
            restockCount: number;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
