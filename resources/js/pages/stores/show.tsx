import { Head, Link } from '@inertiajs/react';
import { HandCoins, Pause, Pencil, Play } from 'lucide-react';
import { useState } from 'react';
import ConfirmDialog from '@/components/confirm-dialog';
import EmptyState from '@/components/empty-state';
import Figure from '@/components/figure';
import Heading from '@/components/heading';
import StaffList, { AddAccount } from '@/components/staff-list';
import StoreDialog from '@/components/store-dialog';
import StorePaymentDialog from '@/components/store-payment-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    dueDate,
    lastActive,
    longDate,
    longDay,
    pausedSince,
    typeName,
} from '@/lib/last-active';
import { cn, peso } from '@/lib/utils';
import { index, pause, resume } from '@/routes/stores';
import { undo } from '@/routes/stores/payments';
import type { Store, StorePayment, User } from '@/types';

type Props = {
    store: Store;
    staff: User[];
    payments: StorePayment[];
    today: string;
};

export default function ShowStore({ store, staff, payments, today }: Props) {
    const [isEditing, setIsEditing] = useState(false);
    const [isPausing, setIsPausing] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const [undoing, setUndoing] = useState<StorePayment | null>(null);

    return (
        <>
            <Head title={store.name} />

            <Heading
                title={store.name}
                description={
                    store.paused_at
                        ? pausedSince(store.paused_at)
                        : `${typeName(store)} · ${lastActive(store)}`
                }
                back={{ title: 'Stores', href: index() }}
            >
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                    <Pencil />
                    Edit
                </Button>
                {store.paused_at ? (
                    <Button asChild>
                        <Link
                            href={resume(store.id)}
                            as="button"
                            preserveScroll
                        >
                            <Play />
                            Resume
                        </Link>
                    </Button>
                ) : (
                    <Button
                        variant="outline"
                        onClick={() => setIsPausing(true)}
                    >
                        <Pause />
                        Pause
                    </Button>
                )}
            </Heading>

            <div className="mb-10 grid grid-cols-2 gap-4 md:gap-6 @4xl:grid-cols-4">
                {store.type === 'laundry' && (
                    <Figure
                        label="Labada"
                        value={peso(store.orders_sum_total ?? 0)}
                        note={`${store.orders_count.toLocaleString('en-PH')} ${store.orders_count === 1 ? 'order' : 'orders'} in the last 30 days`}
                    />
                )}
                <Figure
                    label="Benta"
                    value={peso(store.sales_sum_total ?? 0)}
                    note="In the last 30 days"
                />
                {store.type === 'sari-sari' && (
                    <Figure
                        label="Sales"
                        value={store.sales_count.toLocaleString('en-PH')}
                        note="In the last 30 days"
                    />
                )}
                <Figure
                    label="Paninda"
                    value={store.products_count}
                    note="Products they sell"
                />
                <Figure
                    label="Monthly fee"
                    value={store.monthly_fee ? peso(store.monthly_fee) : 'Free'}
                    note={
                        store.monthly_fee ? dueDate(store) : 'Set a fee in Edit'
                    }
                    className={cn(
                        store.is_late &&
                            'border-transparent bg-out text-out-foreground',
                    )}
                />
            </div>

            {(store.monthly_fee || payments.length > 0) && (
                <section className="mb-10">
                    <div className="mb-6 flex items-center justify-between gap-4">
                        <h2 className="text-2xl font-medium">Payments</h2>
                        {store.monthly_fee && (
                            <Button onClick={() => setIsPaying(true)}>
                                <HandCoins />
                                Record payment
                            </Button>
                        )}
                    </div>
                    <div className="rounded-2xl border bg-card">
                        {payments.length > 0 ? (
                            <ul className="divide-y">
                                {payments.map((payment) => (
                                    <li
                                        key={payment.id}
                                        className={cn(
                                            'flex items-start justify-between gap-4 px-5 py-4 md:px-6',
                                            payment.undone_at &&
                                                'text-muted-foreground',
                                        )}
                                    >
                                        <div className="min-w-0">
                                            <p className="font-medium">
                                                {payment.months}{' '}
                                                {payment.months === 1
                                                    ? 'month'
                                                    : 'months'}{' '}
                                                from{' '}
                                                {longDay(payment.due_before)}
                                            </p>
                                            <p className="text-sm text-muted-foreground">
                                                Recorded{' '}
                                                {longDate(payment.created_at)}
                                            </p>
                                        </div>
                                        <div className="grid shrink-0 justify-items-end gap-1">
                                            <p
                                                className={cn(
                                                    'text-lg leading-6 font-medium tabular-nums',
                                                    payment.undone_at &&
                                                        'line-through',
                                                )}
                                            >
                                                {peso(payment.amount)}
                                            </p>
                                            {payment.undone_at ? (
                                                <Badge variant="secondary">
                                                    Undone
                                                </Badge>
                                            ) : (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        setUndoing(payment)
                                                    }
                                                    className="-mr-3 text-muted-foreground"
                                                >
                                                    Undo
                                                </Button>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <EmptyState title="What this store pays you shows here" />
                        )}
                    </div>
                </section>
            )}

            <div className="mb-6 flex items-center justify-between gap-4">
                <h2 className="text-2xl font-medium">Accounts</h2>
                <AddAccount storeId={store.id} />
            </div>
            <StaffList staff={staff} />

            {isEditing && (
                <StoreDialog
                    open
                    onOpenChange={setIsEditing}
                    store={store}
                    today={today}
                />
            )}
            {isPaying && (
                <StorePaymentDialog
                    open
                    onOpenChange={setIsPaying}
                    store={store}
                />
            )}
            {undoing && (
                <ConfirmDialog
                    title={`Undo the payment of ${peso(undoing.amount)}`}
                    description={`The due date goes back by ${undoing.months} ${undoing.months === 1 ? 'month' : 'months'}.`}
                    label="Undo payment"
                    action={undo([store.id, undoing.id])}
                    onClose={() => setUndoing(null)}
                />
            )}
            {isPausing && (
                <ConfirmDialog
                    title={`Pause ${store.name}`}
                    description="Its accounts can not sell or open anything until you resume it, even if someone is in the middle of a sale. Nothing is deleted."
                    label="Pause store"
                    action={pause(store.id)}
                    onClose={() => setIsPausing(false)}
                />
            )}
        </>
    );
}
