import { Head, Link, usePage, usePoll } from '@inertiajs/react';
import { MessageSquareText, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import ClaimTag from '@/components/claim-tag';
import EmptyState from '@/components/empty-state';
import type { Fee } from '@/components/fee-notice';
import FeeNotice from '@/components/fee-notice';
import Heading from '@/components/heading';
import LaundryPayDialog from '@/components/laundry-pay-dialog';
import SearchBox from '@/components/search-box';
import { SwitchRadios } from '@/components/switch';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Step } from '@/lib/laundry';
import {
    bagsText,
    isLate,
    itemText,
    readyText,
    statusNames,
    steps,
    unpaid,
    when,
} from '@/lib/laundry';
import { cn, peso } from '@/lib/utils';
import { claimed, create, show, update } from '@/routes/laundry';
import type { LaundryOrder } from '@/types';

type Props = { orders: LaundryOrder[]; fee: Fee };

const emptyText: Record<Step, string> = {
    received: 'Nothing is waiting',
    washing: 'Nothing is in the wash',
    ready: 'Nothing is ready to claim',
};

export default function Laundry({ orders, fee }: Props) {
    // The step a phone shows. A wide screen shows all three.
    const [step, setStep] = useState<Step>('received');
    const [text, setText] = useState('');
    const [claiming, setClaiming] = useState<LaundryOrder | null>(null);

    // Someone else in the shop can move an order too.
    usePoll(60_000, { only: ['orders'] });

    const query = text.trim().toLowerCase();
    const found = orders.filter(
        ({ number, customer }) =>
            String(number).startsWith(query) ||
            customer.name.toLowerCase().includes(query) ||
            customer.mobile?.includes(query),
    );
    const lateCount = orders.filter(isLate).length;
    const inStep = (status: Step) =>
        found.filter((order) => order.status === status);

    return (
        <>
            <Head title="Labada" />

            <Heading
                title="Labada"
                description={`${orders.length} in the shop${lateCount > 0 ? `, ${lateCount} late` : ''}`}
            >
                <Button asChild>
                    <Link href={create()}>
                        <Plus />
                        New order
                    </Link>
                </Button>
            </Heading>

            <FeeNotice fee={fee} />

            <div className="mb-6 flex gap-3">
                <SearchBox
                    className="flex-1 md:max-w-96"
                    value={text}
                    onChange={({ target }) => setText(target.value)}
                    placeholder="Number or name"
                    aria-label="Search the laundry in the shop"
                />
                <Button variant="outline" className="h-12" asChild>
                    <Link href={claimed()}>Claimed</Link>
                </Button>
            </div>

            {found.length === 0 ? (
                <div className="rounded-2xl border bg-card">
                    <EmptyState
                        title={
                            query
                                ? `Nothing in the shop matches “${text}”. Look in Claimed too`
                                : 'The laundry you take in shows here until it is claimed'
                        }
                    />
                </div>
            ) : (
                <>
                    {!query && (
                        <SwitchRadios
                            legend="Show"
                            name="step"
                            value={step}
                            options={steps.map((value) => ({
                                value,
                                title: `${statusNames[value]} ${inStep(value).length}`,
                            }))}
                            onChange={setStep}
                            className="mb-4 @4xl:hidden"
                        />
                    )}
                    <div className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-3">
                        {steps.map((status) => (
                            <section
                                key={status}
                                aria-label={statusNames[status]}
                                className={cn(
                                    'grid gap-3',
                                    // A search on a phone looks in every step.
                                    query
                                        ? inStep(status).length === 0 &&
                                              '@max-4xl:hidden'
                                        : status !== step && '@max-4xl:hidden',
                                )}
                            >
                                <h2
                                    className={cn(
                                        'flex items-baseline gap-2 text-xl font-medium',
                                        !query && '@max-4xl:hidden',
                                    )}
                                >
                                    {statusNames[status]}
                                    <span className="text-base font-normal text-muted-foreground tabular-nums">
                                        {inStep(status).length}
                                    </span>
                                </h2>
                                {inStep(status).length > 0 ? (
                                    <ul className="grid gap-3">
                                        {inStep(status).map((order) => (
                                            <OrderCard
                                                key={order.id}
                                                order={order}
                                                onClaim={() =>
                                                    setClaiming(order)
                                                }
                                            />
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="rounded-2xl border border-dashed px-5 py-10 text-center text-muted-foreground">
                                        {emptyText[status]}
                                    </p>
                                )}
                            </section>
                        ))}
                    </div>
                </>
            )}

            {claiming && (
                <LaundryPayDialog
                    open
                    onOpenChange={() => setClaiming(null)}
                    // The newest amounts, because a payment can come in on another phone.
                    order={
                        orders.find(({ id }) => id === claiming.id) ?? claiming
                    }
                    isClaim
                />
            )}
        </>
    );
}

function OrderCard({
    order,
    onClaim,
}: {
    order: LaundryOrder;
    onClaim: () => void;
}) {
    const shop = usePage().props.auth.user.store?.name ?? '';
    const left = unpaid(order);

    return (
        <li className="relative grid gap-4 rounded-2xl border bg-card p-5 transition-colors hover:bg-muted">
            <div className="flex items-start gap-4">
                <ClaimTag number={order.number} />
                <div className="min-w-0 flex-1">
                    {/* The link covers the card. The buttons sit above it. */}
                    <Link
                        href={show(order.id)}
                        className="font-medium outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                    >
                        {order.customer.name}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                        {order.status === 'ready' && order.ready_at
                            ? `Ready since ${when(order.ready_at)}`
                            : `Ready by ${when(order.due_at)}`}
                    </p>
                </div>
                {isLate(order) && (
                    <Badge variant="out" className="text-sm">
                        Late
                    </Badge>
                )}
            </div>

            <div className="grid gap-1 text-sm">
                {order.items.map((item) => (
                    <p key={item.id}>{itemText(item)}</p>
                ))}
                {order.note && (
                    <p className="font-medium">Note: {order.note}</p>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-sm">
                    {bagsText(order)},{' '}
                    {left > 0 ? (
                        <span className="font-medium tabular-nums">
                            {peso(left)} to pay
                        </span>
                    ) : (
                        'paid'
                    )}
                </p>
                <div className="relative z-1 flex gap-2">
                    {order.status === 'ready' ? (
                        <>
                            {order.customer.mobile && (
                                <Button variant="outline" size="sm" asChild>
                                    <a
                                        href={readyText(order, shop)}
                                        aria-label={`Text ${order.customer.name}`}
                                    >
                                        <MessageSquareText />
                                        Text
                                    </a>
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={onClaim}
                            >
                                Hand over
                            </Button>
                        </>
                    ) : (
                        <Button variant="outline" size="sm" asChild>
                            <Link
                                href={update.patch(order.id)}
                                data={{
                                    status:
                                        order.status === 'received'
                                            ? 'washing'
                                            : 'ready',
                                }}
                                as="button"
                                preserveScroll
                                onError={(errors) => {
                                    toast.error(Object.values(errors)[0]);
                                }}
                            >
                                {order.status === 'received'
                                    ? 'Start washing'
                                    : 'Mark as ready'}
                            </Link>
                        </Button>
                    )}
                </div>
            </div>
        </li>
    );
}
