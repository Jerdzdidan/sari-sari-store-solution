import { Head, Link, usePage } from '@inertiajs/react';
import { KeyRound, LogOut } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import Initials from '@/components/initials';
import PasswordDialog from '@/components/password-dialog';
import { Button } from '@/components/ui/button';
import { logout } from '@/routes';

export default function Account() {
    const { user } = usePage().props.auth;
    const [isChanging, setIsChanging] = useState(false);

    return (
        <>
            <Head title="Account" />

            <Heading title="Account" description="How you log in" />

            <section className="max-w-3xl divide-y rounded-2xl border bg-card px-6 lg:px-8">
                <div className="flex items-center gap-4 py-8">
                    <Initials name={user.name} />
                    <div>
                        <p className="text-xl font-medium">{user.name}</p>
                        <p className="text-muted-foreground">
                            {user.username},{' '}
                            {user.role === 'admin' ? 'admin' : 'staff'}
                        </p>
                    </div>
                </div>
                <Row
                    title="Password"
                    description="Changing it logs out your other phones and computers"
                >
                    <Button
                        variant="outline"
                        onClick={() => setIsChanging(true)}
                    >
                        <KeyRound />
                        Change password
                    </Button>
                </Row>
                <Row
                    title="This device"
                    description="Log out when you share it with someone else"
                >
                    <Button variant="outline" asChild>
                        <Link href={logout()} as="button">
                            <LogOut />
                            Log out
                        </Link>
                    </Button>
                </Row>
            </section>

            <PasswordDialog open={isChanging} onOpenChange={setIsChanging} />
        </>
    );
}

function Row({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid gap-1">
                <h2 className="font-medium">{title}</h2>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            {children}
        </div>
    );
}
