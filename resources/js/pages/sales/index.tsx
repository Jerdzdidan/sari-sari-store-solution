import { Head, Link, router, usePage } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, HandCoins, Plus } from 'lucide-react';
import { useState } from 'react';
import ConfirmDialog from '@/components/confirm-dialog';
import DatePicker from '@/components/date-picker';
import EmptyState from '@/components/empty-state';
import Figure from '@/components/figure';
import Heading from '@/components/heading';
import LaundryPayments from '@/components/laundry-payments';
import ScrollList from '@/components/scroll-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { addDays } from '@/lib/days';
import { cn, peso } from '@/lib/utils';
import { show as customer } from '@/routes/customers';
import { cancel, create, index } from '@/routes/sales';
import type { LaundryPayment, Paginated, Sale } from '@/types';

type Props = {
    /** A day like 2026-12-26. */
    date: string;
    today: string;
    totals: {
        count: number;
        sales: number;
        utang: number;
        paid: number;
        cash: number;
        /** Cash of earlier days, returned after a cancel or an undone payment. */
        givenBack: number;
        /** Only sent to an admin. */
        profit: number | null;
    };
    /** Only sent to a laundry shop. */
    laundry: {
        /** Orders they took in on this day. */
        count: number;
        total: number;
        gcash: number;
        /** What was not paid when it left the shop on this day. */
        utang: number;
        payments: LaundryPayment[];
    } | null;
    sales: Paginated<Sale>;
};

const longDate = new Intl.DateTimeFormat('en-PH', { dateStyle: 'full' });
const time = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
});

const onDay = (date: string) => index({ query: { date } });

export default function Sales({ date, today, totals, laundry, sales }: Props) {
    const { user } = usePage().props.auth;
    const [cancelling, setCancelling] = useState<Sale | null>(null);
    // Profit is only about goods, so it says too little about a laundry shop.
    const profit = laundry ? null : totals.profit;

    return (
        <>
            <Head title="Sales" />

            <Heading
                title="Sales"
                description={longDate.format(new Date(`${date}T00:00:00`))}
            >
                <Button asChild>
                    <Link href={create()}>
                        <Plus />
                        New sale
                    </Link>
                </Button>
            </Heading>

            <nav aria-label="Day" className="mb-6 flex items-center gap-2">
                <Button variant="outline" size="icon" asChild>
                    <Link
                        href={onDay(addDays(date, -1))}
                        aria-label="The day before"
                    >
                        <ChevronLeft />
                    </Link>
                </Button>
                <DatePicker
                    value={date}
                    today={today}
                    onChange={(day) => router.visit(onDay(day))}
                />
                {date < today && (
                    <Button variant="outline" size="icon" asChild>
                        <Link
                            href={onDay(addDays(date, 1))}
                            aria-label="The next day"
                        >
                            <ChevronRight />
                        </Link>
                    </Button>
                )}
            </nav>

            <div
                className={cn(
                    'mb-6 grid grid-cols-2 gap-4 md:gap-6',
                    laundry
                        ? '@4xl:grid-cols-5'
                        : profit !== null
                          ? '@4xl:grid-cols-4'
                          : '@4xl:grid-cols-3',
                )}
            >
                {laundry && (
                    <Figure
                        label="Labada"
                        value={peso(laundry.total)}
                        note={`${laundry.count} ${laundry.count === 1 ? 'order' : 'orders'} taken in`}
                        className="col-span-2 @4xl:col-span-1"
                    />
                )}
                <Figure
                    label="Benta"
                    value={peso(totals.sales)}
                    note={`${totals.count} ${totals.count === 1 ? 'sale' : 'sales'}`}
                    className={cn(
                        !laundry &&
                            profit === null &&
                            'col-span-2 @4xl:col-span-1',
                    )}
                />
                {profit !== null && (
                    <Figure
                        label="Profit"
                        value={peso(profit)}
                        note="Benta less what the goods cost you"
                    />
                )}
                <Figure
                    label="Cash received"
                    value={peso(totals.cash)}
                    note={
                        totals.givenBack > 0
                            ? `Less ${peso(totals.givenBack)} given back for earlier days`
                            : `With ${peso(totals.paid)} paid on utang`
                    }
                />
                {laundry && (
                    <Figure
                        label="GCash"
                        value={peso(laundry.gcash)}
                        note="Check that it arrived in your GCash"
                    />
                )}
                <Figure
                    label="New utang"
                    value={peso(totals.utang + (laundry?.utang ?? 0))}
                    note={
                        laundry
                            ? 'Handed over, but not paid yet'
                            : 'Sold, but not paid yet'
                    }
                />
            </div>

            {laundry && laundry.payments.length > 0 && (
                <section className="mb-6 overflow-hidden rounded-2xl border bg-card">
                    <h2 className="border-b px-5 py-5 text-xl font-medium md:px-6">
                        Payments
                    </h2>
                    <LaundryPayments payments={laundry.payments} />
                </section>
            )}

            <div className="overflow-hidden rounded-2xl border bg-card">
                {laundry && (
                    <h2 className="border-b px-5 py-5 text-xl font-medium md:px-6">
                        Benta
                    </h2>
                )}
                <ScrollList
                    data="sales"
                    empty={
                        sales.data.length === 0 && (
                            <EmptyState
                                title={
                                    date === today
                                        ? 'No sales yet today'
                                        : 'No sales on this day'
                                }
                            />
                        )
                    }
                >
                    {sales.data.map((sale) => {
                        const isCancelled = sale.cancelled_at !== null;

                        return (
                            <li
                                key={sale.id}
                                className={cn(
                                    'flex items-start gap-4 px-5 py-4 md:px-6',
                                    isCancelled && 'text-muted-foreground',
                                )}
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium">
                                        {sale.items
                                            .map(
                                                ({ quantity, product }) =>
                                                    `${quantity} ${product.name}`,
                                            )
                                            .join(', ')}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {sale.user.name} ·{' '}
                                        {time.format(new Date(sale.created_at))}
                                    </p>
                                    {sale.customer && (
                                        <Badge
                                            variant="low"
                                            className="mt-2"
                                            asChild
                                        >
                                            <Link
                                                href={customer(
                                                    sale.customer.id,
                                                )}
                                            >
                                                <HandCoins />
                                                Utang, {sale.customer.name}
                                            </Link>
                                        </Badge>
                                    )}
                                </div>
                                <div className="grid shrink-0 justify-items-end gap-1 text-right">
                                    <p
                                        className={cn(
                                            'text-lg leading-6 font-medium tabular-nums',
                                            isCancelled && 'line-through',
                                        )}
                                    >
                                        {peso(sale.total)}
                                    </p>
                                    {isCancelled ? (
                                        <Badge variant="secondary">
                                            Cancelled
                                        </Badge>
                                    ) : (
                                        (user.role === 'admin' ||
                                            user.id === sale.user.id) && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                aria-label={`Cancel the sale of ${peso(sale.total)}`}
                                                onClick={() =>
                                                    setCancelling(sale)
                                                }
                                                className="-mr-3 text-muted-foreground"
                                            >
                                                Cancel
                                            </Button>
                                        )
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ScrollList>
            </div>

            {cancelling && (
                <ConfirmDialog
                    title={`Cancel the sale of ${peso(cancelling.total)}`}
                    description={
                        cancelling.customer
                            ? `The goods go back in stock, and ${cancelling.customer.name} no longer owes this.`
                            : 'The goods go back in stock. Give the cash back to the customer.'
                    }
                    label="Cancel sale"
                    action={cancel(cancelling.id)}
                    onClose={() => setCancelling(null)}
                />
            )}
        </>
    );
}
