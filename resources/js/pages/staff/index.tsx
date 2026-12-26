import { Head, Link, usePage } from '@inertiajs/react';
import { Ellipsis, Pencil, Plus, UserMinus } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import Initials from '@/components/initials';
import StaffDialog from '@/components/staff-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { destroy } from '@/routes/staff';
import type { User } from '@/types';

type OpenDialog = { name: 'add' } | { name: 'edit' | 'remove'; staff: User };

export default function StaffIndex({ staff }: { staff: User[] }) {
    const { user: self } = usePage().props.auth;
    const [dialog, setDialog] = useState<OpenDialog | null>(null);
    const close = () => setDialog(null);

    return (
        <>
            <Head title="Staff" />

            <Heading title="Staff" description="Everyone who can log in">
                <Button onClick={() => setDialog({ name: 'add' })}>
                    <Plus />
                    Add account
                </Button>
            </Heading>

            <ul className="grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
                {staff.map((user) => (
                    <li
                        key={user.id}
                        className="flex items-center gap-4 rounded-2xl border bg-card p-6"
                    >
                        <Initials name={user.name} />
                        <div className="min-w-0 flex-1">
                            <p className="text-lg leading-7 font-medium">
                                {user.name}
                                {user.id === self.id && (
                                    <span className="font-normal text-muted-foreground">
                                        {' '}
                                        (you)
                                    </span>
                                )}
                            </p>
                            <p className="text-muted-foreground">
                                {user.username}
                            </p>
                        </div>
                        <Badge
                            variant="secondary"
                            className="px-3 py-1 text-sm capitalize"
                        >
                            {user.role}
                        </Badge>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`More for ${user.name}`}
                                    className="text-muted-foreground"
                                >
                                    <Ellipsis className="size-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                    onSelect={() =>
                                        setDialog({ name: 'edit', staff: user })
                                    }
                                >
                                    <Pencil />
                                    Edit
                                </DropdownMenuItem>
                                {user.id !== self.id && (
                                    <DropdownMenuItem
                                        variant="destructive"
                                        onSelect={() =>
                                            setDialog({
                                                name: 'remove',
                                                staff: user,
                                            })
                                        }
                                    >
                                        <UserMinus />
                                        Remove
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </li>
                ))}
            </ul>

            {(dialog?.name === 'add' || dialog?.name === 'edit') && (
                <StaffDialog
                    open
                    onOpenChange={close}
                    staff={dialog.name === 'edit' ? dialog.staff : undefined}
                />
            )}
            {dialog?.name === 'remove' && (
                <Dialog open onOpenChange={close}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                Remove {dialog.staff.name}
                            </DialogTitle>
                            <DialogDescription className="text-base">
                                They are logged out and can no longer log in.
                                Their name stays in the history.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <DialogClose asChild>
                                <Button variant="outline">Cancel</Button>
                            </DialogClose>
                            <Button variant="destructive" asChild>
                                <Link
                                    href={destroy(dialog.staff.id)}
                                    as="button"
                                    onSuccess={close}
                                >
                                    Remove account
                                </Link>
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </>
    );
}
