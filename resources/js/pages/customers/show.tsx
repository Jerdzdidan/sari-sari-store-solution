import { Head, Link, usePage } from '@inertiajs/react';
import {
    HandCoins,
    Pencil,
    ShoppingBasket,
    WashingMachine,
} from 'lucide-react';
import { useState } from 'react';
import ConfirmDialog from '@/components/confirm-dialog';
import CustomerDialog from '@/components/customer-dialog';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import PaymentDialog from '@/components/payment-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn, peso } from '@/lib/utils';
import { index } from '@/routes/customers';
import { show as showOrder } from '@/routes/laundry';
import { undo } from '@/routes/payments';
import { cancel } from '@/routes/sales';
import type { Customer, User } from '@/types';

type Entry = {
    id: number;
    /** An order is laundry that left the shop before everything was paid. */
    type: 'sale' | 'payment' | 'order';
    amount: string;
    items: string | null;
    user: Pick<User, 'id' | 'name'>;
    created_at: string;
    undone_at: string | null;
};

type Props = { customer: Customer; entries: Entry[] };

const madeAt = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
});

export default function ShowCustomer({ customer, entries }: Props) {
    const { user } = usePage().props.auth;
    const isAdmin = user.role === 'admin';
    const [dialog, setDialog] = useState<'pay' | 'edit' | Entry | null>(null);
    const close = () => setDialog(null);
    const balance = Number(customer.balance);

    return (
        <>
            <Head title={customer.name} />

            <Heading
                title={customer.name}
                description={customer.mobile}
                back={{ title: 'Utang', href: index() }}
            >
                {isAdmin && (
                    <Button variant="outline" onClick={() => setDialog('edit')}>
                        <Pencil />
                        Edit
                    </Button>
                )}
            </Heading>

            <div className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-[22rem_minmax(0,1fr)]">
                <section className="grid gap-6 rounded-2xl border bg-card p-6">
                    <div className="grid gap-3">
                        <h2 className="text-base font-medium">
                            {balance < 0 ? 'Paid too much' : 'Owes you'}
                        </h2>
                        <p className="text-5xl leading-none font-medium tabular-nums">
                            {peso(Math.abs(balance))}
                        </p>
                    </div>
                    <Button
                        onClick={() => setDialog('pay')}
                        disabled={balance <= 0}
                        className="h-13 text-base"
                    >
                        <HandCoins />
                        Record payment
                    </Button>
                </section>

                <section className="overflow-hidden rounded-2xl border bg-card">
                    <h2 className="border-b px-5 py-5 text-xl font-medium md:px-6">
                        Utang and payments
                    </h2>
                    <ul className="divide-y">
                        {entries.map((entry) => {
                            const isPayment = entry.type === 'payment';
                            const isUndone = entry.undone_at !== null;
                            const Icon = {
                                payment: HandCoins,
                                sale: ShoppingBasket,
                                order: WashingMachine,
                            }[entry.type];

                            return (
                                <li
                                    key={`${entry.type} ${entry.id}`}
                                    className={cn(
                                        'flex items-start gap-4 px-5 py-4 md:px-6',
                                        isUndone && 'text-muted-foreground',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'grid size-10 shrink-0 place-items-center rounded-full bg-low text-low-foreground',
                                            isPayment &&
                                                'bg-primary/10 text-primary',
                                            isUndone &&
                                                'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        <Icon
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium">
                                            {entry.type === 'order' ? (
                                                <Link
                                                    href={showOrder(entry.id)}
                                                    className="underline-offset-4 hover:underline"
                                                >
                                                    {entry.items}
                                                </Link>
                                            ) : (
                                                (entry.items ?? 'Payment')
                                            )}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {entry.user.name} ·{' '}
                                            {madeAt.format(
                                                new Date(entry.created_at),
                                            )}
                                        </p>
                                    </div>
                                    <div className="grid shrink-0 justify-items-end gap-1">
                                        <p
                                            className={cn(
                                                'text-lg leading-6 font-medium tabular-nums',
                                                isUndone && 'line-through',
                                            )}
                                        >
                                            {isPayment ? '−' : '+'}
                                            {peso(entry.amount)}
                                        </p>
                                        {isUndone ? (
                                            <Badge variant="secondary">
                                                {isPayment
                                                    ? 'Undone'
                                                    : 'Cancelled'}
                                            </Badge>
                                        ) : (
                                            entry.type !== 'order' &&
                                            (isAdmin ||
                                                user.id === entry.user.id) && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        setDialog(entry)
                                                    }
                                                    className="-mr-3 text-muted-foreground"
                                                >
                                                    {isPayment
                                                        ? 'Undo'
                                                        : 'Cancel'}
                                                </Button>
                                            )
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                        {Number(customer.opening_balance) > 0 && (
                            <li className="flex justify-between gap-4 px-5 py-5 md:px-6">
                                <span className="font-medium">
                                    From your notebook
                                </span>
                                <span className="text-lg leading-6 font-medium tabular-nums">
                                    +{peso(customer.opening_balance)}
                                </span>
                            </li>
                        )}
                    </ul>
                    {entries.length === 0 &&
                        Number(customer.opening_balance) === 0 && (
                            <EmptyState title="Their utang and payments show here" />
                        )}
                </section>
            </div>

            {dialog === 'pay' && (
                <PaymentDialog open onOpenChange={close} customer={customer} />
            )}
            {dialog === 'edit' && (
                <CustomerDialog open onOpenChange={close} customer={customer} />
            )}
            {dialog !== null &&
                typeof dialog === 'object' &&
                (dialog.type === 'payment' ? (
                    <ConfirmDialog
                        title={`Undo the payment of ${peso(dialog.amount)}`}
                        description={`${customer.name} will owe this again.`}
                        label="Undo payment"
                        action={undo(dialog.id)}
                        onClose={close}
                    />
                ) : (
                    <ConfirmDialog
                        title={`Cancel the sale of ${peso(dialog.amount)}`}
                        description={`The goods go back in stock, and ${customer.name} no longer owes this.`}
                        label="Cancel sale"
                        action={cancel(dialog.id)}
                        onClose={close}
                    />
                ))}
        </>
    );
}
