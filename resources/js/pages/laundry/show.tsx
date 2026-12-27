import { Head, Link, router, usePage } from '@inertiajs/react';
import { MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import ClaimTag from '@/components/claim-tag';
import ConfirmDialog from '@/components/confirm-dialog';
import Heading from '@/components/heading';
import LaundryPayDialog from '@/components/laundry-pay-dialog';
import LaundryPayments from '@/components/laundry-payments';
import { SwitchRadios } from '@/components/switch';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { peso } from '@/lib/utils';
import { show as showCustomer } from '@/routes/customers';
import { cancel, claimed, index, unclaim, update } from '@/routes/laundry';
import { undo } from '@/routes/payments';
import type { LaundryOrder, LaundryPayment, User } from '@/types';

type Props = {
    order: LaundryOrder & {
        /** Who took it in. */
        user: Pick<User, 'id' | 'name'>;
        /** Who handed it over. */
        claimer: Pick<User, 'id' | 'name'> | null;
        payments: LaundryPayment[];
    };
};

export default function ShowOrder({ order }: Props) {
    const { user } = usePage().props.auth;
    const [dialog, setDialog] = useState<
        'claim' | 'pay' | 'cancel' | LaundryPayment | null
    >(null);
    const close = () => setDialog(null);
    const isAdmin = user.role === 'admin';
    const isClaimed = order.status === 'claimed';
    const isCancelled = order.status === 'cancelled';
    const isInShop = !isClaimed && !isCancelled;
    const left = unpaid(order);
    const paid = Number(order.paid);

    return (
        <>
            <Head title={`No. ${order.number}`} />

            <Heading
                title={order.customer.name}
                description={
                    isClaimed && order.claimed_at
                        ? `Claimed ${when(order.claimed_at)}`
                        : isCancelled
                          ? 'Cancelled'
                          : `Ready by ${when(order.due_at)}`
                }
                back={
                    isInShop
                        ? { title: 'Labada', href: index() }
                        : { title: 'Claimed', href: claimed() }
                }
            >
                {!isCancelled &&
                    (isAdmin || (isInShop && order.user.id === user.id)) && (
                        <Button
                            variant="outline"
                            onClick={() => setDialog('cancel')}
                        >
                            Cancel order
                        </Button>
                    )}
            </Heading>

            <div className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-[24rem_minmax(0,1fr)]">
                <section className="grid gap-6 rounded-2xl border bg-card p-6">
                    <div className="grid justify-items-center gap-4 text-center">
                        <ClaimTag number={order.number} className="h-36" />
                        {isInShop && (
                            <p className="text-muted-foreground">
                                Write this number on the stub and on{' '}
                                {order.bags === 1
                                    ? 'the bag'
                                    : `all ${order.bags} bags`}
                            </p>
                        )}
                        {isLate(order) && (
                            <Badge variant="out" className="text-sm">
                                Late
                            </Badge>
                        )}
                    </div>

                    {isInShop && (
                        <>
                            <SwitchRadios
                                legend="Where it is"
                                name="status"
                                value={order.status}
                                options={steps.map((value) => ({
                                    value,
                                    title: statusNames[value],
                                }))}
                                onChange={(status) =>
                                    router.patch(
                                        update.url(order.id),
                                        { status },
                                        {
                                            preserveScroll: true,
                                            onError: (errors) => {
                                                toast.error(
                                                    Object.values(errors)[0],
                                                );
                                            },
                                        },
                                    )
                                }
                            />
                            <div className="grid gap-3">
                                <Button
                                    onClick={() => setDialog('claim')}
                                    className="h-13 text-base"
                                >
                                    Hand over
                                </Button>
                                {order.status === 'ready' &&
                                    order.customer.mobile && (
                                        <Button
                                            variant="outline"
                                            className="h-13 text-base"
                                            asChild
                                        >
                                            <a
                                                href={readyText(
                                                    order,
                                                    user.store?.name ?? '',
                                                )}
                                            >
                                                <MessageSquareText />
                                                Text that it is ready
                                            </a>
                                        </Button>
                                    )}
                                {left > 0 && (
                                    <Button
                                        variant="outline"
                                        onClick={() => setDialog('pay')}
                                        className="h-13 text-base"
                                    >
                                        Record payment
                                    </Button>
                                )}
                            </div>
                        </>
                    )}
                    {isClaimed &&
                        (isAdmin || order.claimer?.id === user.id) && (
                            <Button
                                variant="outline"
                                className="h-13 text-base"
                                asChild
                            >
                                <Link
                                    href={unclaim(order.id)}
                                    as="button"
                                    preserveScroll
                                >
                                    Put back in the shop
                                </Link>
                            </Button>
                        )}
                </section>

                <div className="grid grid-cols-1 gap-6">
                    <section className="rounded-2xl border bg-card">
                        <h2 className="border-b px-5 py-5 text-xl font-medium md:px-6">
                            Order
                        </h2>
                        <ul className="grid gap-3 px-5 py-5 md:px-6">
                            {order.items.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex justify-between gap-4"
                                >
                                    <span>{itemText(item)}</span>
                                    <span className="tabular-nums">
                                        {peso(item.amount)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <dl className="grid gap-3 border-t px-5 py-5 md:px-6">
                            <Row label="Total">
                                <span className="font-medium">
                                    {peso(order.total)}
                                </span>
                            </Row>
                            {!isCancelled && (
                                <>
                                    <Row label="Paid">{peso(paid)}</Row>
                                    {left > 0 && (
                                        <Row
                                            label={
                                                isClaimed
                                                    ? 'Went to utang'
                                                    : 'Left to pay'
                                            }
                                        >
                                            <span className="font-medium">
                                                {peso(left)}
                                            </span>
                                        </Row>
                                    )}
                                </>
                            )}
                        </dl>
                        <dl className="grid gap-3 border-t px-5 py-5 md:px-6">
                            <Row label="Customer">
                                <Link
                                    href={showCustomer(order.customer.id)}
                                    className="text-primary underline-offset-4 hover:underline"
                                >
                                    {order.customer.name}
                                </Link>
                            </Row>
                            {order.customer.mobile && (
                                <Row label="Mobile">
                                    <a
                                        href={`tel:${order.customer.mobile}`}
                                        className="text-primary underline-offset-4 hover:underline"
                                    >
                                        {order.customer.mobile}
                                    </a>
                                </Row>
                            )}
                            <Row label="Bags">{bagsText(order)}</Row>
                            {order.note && <Row label="Note">{order.note}</Row>}
                            <Row label="Taken in">
                                {when(order.created_at)}, {order.user.name}
                            </Row>
                            {order.ready_at && (
                                <Row label="Ready">{when(order.ready_at)}</Row>
                            )}
                            {isClaimed && order.claimed_at && (
                                <Row label="Handed over">
                                    {when(order.claimed_at)},{' '}
                                    {order.claimer?.name}
                                </Row>
                            )}
                        </dl>
                    </section>

                    {order.payments.length > 0 && (
                        <section className="overflow-hidden rounded-2xl border bg-card">
                            <h2 className="border-b px-5 py-5 text-xl font-medium md:px-6">
                                Payments
                            </h2>
                            <LaundryPayments
                                payments={order.payments}
                                canUndo={(payment) =>
                                    isAdmin || payment.user.id === user.id
                                }
                                onUndo={setDialog}
                            />
                        </section>
                    )}
                </div>
            </div>

            {(dialog === 'claim' || dialog === 'pay') && (
                <LaundryPayDialog
                    open
                    onOpenChange={close}
                    order={order}
                    isClaim={dialog === 'claim'}
                />
            )}
            {dialog === 'cancel' && (
                <ConfirmDialog
                    title={`Cancel no. ${order.number}`}
                    description={`${paid > 0 ? `Give ${peso(paid)} back to ${order.customer.name}. ` : ''}The order stays in Claimed, marked as cancelled.`}
                    label="Cancel order"
                    action={cancel(order.id)}
                    onClose={close}
                />
            )}
            {dialog !== null && typeof dialog === 'object' && (
                <ConfirmDialog
                    title={`Undo the payment of ${peso(dialog.amount)}`}
                    description={
                        isClaimed
                            ? `${order.customer.name} will owe this.`
                            : 'It is left to pay again.'
                    }
                    label="Undo payment"
                    action={undo(dialog.id)}
                    onClose={close}
                />
            )}
        </>
    );
}

function Row({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div className="flex justify-between gap-4">
            <dt className="shrink-0 text-muted-foreground">{label}</dt>
            <dd className="text-right tabular-nums first-letter:uppercase">
                {children}
            </dd>
        </div>
    );
}
