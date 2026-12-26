import { Head, Link } from '@inertiajs/react';
import { ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import StoreDialog from '@/components/store-dialog';
import { Button } from '@/components/ui/button';
import { lastActive } from '@/lib/last-active';
import { peso } from '@/lib/utils';
import { show } from '@/routes/stores';
import type { Store } from '@/types';

export default function Stores({ stores }: { stores: Store[] }) {
    const [isAdding, setIsAdding] = useState(false);

    return (
        <>
            <Head title="Stores" />

            <Heading
                title="Stores"
                description={`${stores.length} ${stores.length === 1 ? 'store uses' : 'stores use'} this system`}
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
                                        <span className="text-sm text-muted-foreground">
                                            {lastActive(store.last_active_at)}
                                        </span>
                                    </span>
                                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                                </span>
                                <span className="grid gap-1">
                                    <span className="text-3xl leading-none font-medium tabular-nums">
                                        {peso(store.sales_sum_total ?? 0)}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        {store.sales_count.toLocaleString(
                                            'en-PH',
                                        )}{' '}
                                        {store.sales_count === 1
                                            ? 'sale'
                                            : 'sales'}{' '}
                                        in 30 days, {store.products_count}{' '}
                                        {store.products_count === 1
                                            ? 'product'
                                            : 'products'}
                                    </span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="rounded-2xl border bg-card">
                    <EmptyState title="Add the first sari-sari store, with an account for its admin" />
                </div>
            )}

            <StoreDialog open={isAdding} onOpenChange={setIsAdding} />
        </>
    );
}
