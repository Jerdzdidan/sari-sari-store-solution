import { Link } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { when } from '@/lib/laundry';
import { cn, peso } from '@/lib/utils';
import { show as showCustomer } from '@/routes/customers';
import { show as showOrder } from '@/routes/laundry';
import type { LaundryPayment } from '@/types';

/** What was paid in a laundry shop. A row says who paid, and for what, when that was sent along. */
export default function LaundryPayments({
    payments,
    onUndo,
    canUndo = () => false,
}: {
    payments: LaundryPayment[];
    onUndo?: (payment: LaundryPayment) => void;
    canUndo?: (payment: LaundryPayment) => boolean;
}) {
    return (
        <ul className="divide-y">
            {payments.map((payment) => {
                const how = payment.paid_with === 'gcash' ? 'GCash' : 'Cash';

                return (
                    <li
                        key={payment.id}
                        className={cn(
                            'flex items-start justify-between gap-4 px-5 py-4 md:px-6',
                            payment.undone_at && 'text-muted-foreground',
                        )}
                    >
                        <div className="min-w-0">
                            <p className="font-medium">
                                {payment.customer ? (
                                    <Link
                                        href={
                                            payment.order
                                                ? showOrder(payment.order.id)
                                                : showCustomer(
                                                      payment.customer.id,
                                                  )
                                        }
                                        className="underline-offset-4 hover:underline"
                                    >
                                        {payment.order
                                            ? `No. ${payment.order.number}`
                                            : 'Utang'}
                                        , {payment.customer.name}
                                    </Link>
                                ) : (
                                    how
                                )}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {payment.customer && `${how} · `}
                                {payment.user.name} · {when(payment.created_at)}
                            </p>
                        </div>
                        <div className="grid shrink-0 justify-items-end gap-1">
                            <p
                                className={cn(
                                    'text-lg leading-6 font-medium tabular-nums',
                                    payment.undone_at && 'line-through',
                                )}
                            >
                                {peso(payment.amount)}
                            </p>
                            {payment.undone_at ? (
                                <Badge variant="secondary">Undone</Badge>
                            ) : (
                                canUndo(payment) && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onUndo?.(payment)}
                                        className="-mr-3 text-muted-foreground"
                                    >
                                        Undo
                                    </Button>
                                )
                            )}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
