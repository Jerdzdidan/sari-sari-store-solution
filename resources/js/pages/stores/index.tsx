import { Head, Link } from '@inertiajs/react';
import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import StoreDialog from '@/components/store-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { dueDate, lastActive, pausedSince, typeName } from '@/lib/last-active';
import { peso } from '@/lib/utils';
import { show } from '@/routes/stores';
import type { Store } from '@/types';

type Props = { stores: Store[]; today: string };

export default function Stores({ stores, today }: Props) {
    const [isAdding, setIsAdding] = useState(false);
    const lateCount = stores.filter((store) => store.is_late).length;

    return (
        <>
            <Head title="Stores" />

            <Heading
                title="Stores"
                description={`${stores.length} ${stores.length === 1 ? 'store uses' : 'stores use'} this system${lateCount > 0 ? `, ${lateCount} ${lateCount === 1 ? 'is' : 'are'} late` : ''}`}
            >
                <Button onClick={() => setIsAdding(true)}>
                    <Plus />
                    Add store
                </Button>
            </Heading>

            {stores.length > 0 ? (
                <ul className="grid gap-6 @2xl:grid-cols-2 @6xl:grid-cols-3">
                    {stores.map((store) => (
                        <li key={store.id}>
                            <Link
                                href={show(store.id)}
                                className="grid h-full content-start gap-6 rounded-2xl border bg-card p-6 transition-colors hover:bg-muted"
                            >
                                <span className="flex items-start justify-between gap-4">
                                    <span className="grid min-w-0 gap-1">
                                        <span className="text-xl font-medium">
                                            {store.name}
                                        </span>
                                        {store.paused_at ? (
                                            <Badge
                                                variant="low"
                                                className="text-sm"
                                            >
                                                {pausedSince(store.paused_at)}
                                            </Badge>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">
                                                {typeName(store)} ·{' '}
                                                {lastActive(store)}
                                            </span>
                                        )}
                                    </span>
                                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                                </span>
                                <span className="grid gap-1">
                                    <span className="text-3xl leading-none font-medium tabular-nums">
                                        {peso(
                                            Number(store.sales_sum_total) +
                                                Number(store.orders_sum_total),
                                        )}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {store.type === 'laundry' &&
                                            `${store.orders_count.toLocaleString('en-PH')} ${store.orders_count === 1 ? 'order' : 'orders'} and `}
                                        {store.sales_count.toLocaleString(
                                            'en-PH',
                                        )}{' '}
                                        {store.sales_count === 1
                                            ? 'sale'
                                            : 'sales'}{' '}
                                        in 30 days
                                        {store.type !== 'laundry' &&
                                            `, ${store.products_count} ${store.products_count === 1 ? 'product' : 'products'}`}
                                    </span>
                                </span>
                                {store.monthly_fee && !store.paused_at && (
                                    <span className="flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
                                        <span className="tabular-nums">
                                            {peso(store.monthly_fee)} a month
                                        </span>
                                        {store.is_late ? (
                                            <Badge
                                                variant="out"
                                                className="text-sm"
                                            >
                                                {dueDate(store)}
                                            </Badge>
                                        ) : (
                                            <span className="text-muted-foreground">
                                                {dueDate(store)}
                                            </span>
                                        )}
                                    </span>
                                )}
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="rounded-2xl border bg-card">
                    <EmptyState title="Add the first store, with an account for its admin" />
                </div>
            )}

            {isAdding && (
                <StoreDialog open onOpenChange={setIsAdding} today={today} />
            )}
        </>
    );
}
