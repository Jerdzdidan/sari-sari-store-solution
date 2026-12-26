import { Head, Link, usePage } from '@inertiajs/react';
import { LogOut, RotateCw } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import Awning from '@/components/awning';
import { Button } from '@/components/ui/button';
import { dashboard, logout } from '@/routes';

/** All that the accounts of a paused store can open. */
export default function Paused() {
    const { name, auth } = usePage().props;

    return (
        <main className="grid min-h-svh place-items-center px-5 py-10">
            <Head title="Paused" />

            <div className="w-full max-w-md overflow-hidden rounded-2xl border bg-card">
                <Awning className="block h-5 w-full" />
                <div className="grid gap-8 px-6 py-10 sm:px-10">
                    <AppLogoIcon className="size-14" />
                    <div className="grid gap-3">
                        <h1 className="text-4xl leading-tight font-medium">
                            Sarado muna
                        </h1>
                        <p className="text-lg text-muted-foreground">
                            {auth.user.store?.name} is paused. Your products,
                            sales and utang are all kept.
                        </p>
                        <p className="text-lg text-muted-foreground">
                            To open it again, talk to the person who set up{' '}
                            {name} for you.
                        </p>
                    </div>
                    <div className="grid gap-3">
                        <Button asChild className="h-13 text-base">
                            <Link href={dashboard()}>
                                <RotateCw />
                                Try again
                            </Link>
                        </Button>
                        <Button
                            variant="outline"
                            asChild
                            className="h-13 text-base"
                        >
                            <Link href={logout()} as="button">
                                <LogOut />
                                Log out
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </main>
    );
}
