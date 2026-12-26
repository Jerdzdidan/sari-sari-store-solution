import { usePage } from '@inertiajs/react';
import { Ellipsis, Pencil, Plus, UserMinus } from 'lucide-react';
import { useState } from 'react';
import ConfirmDialog from '@/components/confirm-dialog';
import Initials from '@/components/initials';
import StaffDialog from '@/components/staff-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { destroy } from '@/routes/staff';
import type { User } from '@/types';

/** The owner says which store the account is for. An admin always adds to their own. */
export function AddAccount({ storeId }: { storeId?: number }) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <Button onClick={() => setIsOpen(true)}>
                <Plus />
                Add account
            </Button>
            <StaffDialog
                open={isOpen}
                onOpenChange={setIsOpen}
                storeId={storeId}
            />
        </>
    );
}

export default function StaffList({ staff }: { staff: User[] }) {
    const { user: self } = usePage().props.auth;
    const [dialog, setDialog] = useState<{
        name: 'edit' | 'remove';
        staff: User;
    } | null>(null);
    const close = () => setDialog(null);

    return (
        <>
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

            {dialog?.name === 'edit' && (
                <StaffDialog open onOpenChange={close} staff={dialog.staff} />
            )}
            {dialog?.name === 'remove' && (
                <ConfirmDialog
                    title={`Remove ${dialog.staff.name}`}
                    description="They are logged out and can no longer log in. Their name stays in the history."
                    label="Remove account"
                    action={destroy(dialog.staff.id)}
                    onClose={close}
                />
            )}
        </>
    );
}
