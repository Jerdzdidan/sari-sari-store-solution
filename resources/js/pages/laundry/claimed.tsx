import { Head, Link, router } from '@inertiajs/react';
import ClaimTag from '@/components/claim-tag';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import ScrollList from '@/components/scroll-list';
import SearchBox from '@/components/search-box';
import { Badge } from '@/components/ui/badge';
import { useSearch } from '@/hooks/use-search';
import { itemText, unpaid, when } from '@/lib/laundry';
import { cn, peso } from '@/lib/utils';
import { claimed, index, show } from '@/routes/laundry';
import type { LaundryOrder, Paginated } from '@/types';

type Props = { orders: Paginated<LaundryOrder>; search: string };

export default function Claimed({ orders, search }: Props) {
    const onSearch = useSearch((text) =>
        router.visit(claimed({ query: { search: text || undefined } }), {
            only: ['orders', 'search'],
            reset: ['orders'],
            preserveState: true,
            replace: true,
        }),
    );

    return (
        <>
            <Head title="Claimed" />

            <Heading
                title="Claimed"
                description="Laundry that left the shop, and cancelled orders"
                back={{ title: 'Labada', href: index() }}
            />

            <SearchBox
                className="mb-6 md:w-96"
                defaultValue={search}
                onChange={onSearch}
                placeholder="Number or name"
                aria-label="Search claimed laundry"
            />

            <div className="overflow-hidden rounded-2xl border bg-card">
                <ScrollList
                    data="orders"
                    empty={
                        orders.data.length === 0 && (
                            <EmptyState
                                title={
                                    search
                                        ? `Nothing matches “${search}”`
                                        : 'Laundry goes here when you hand it over'
                                }
                            />
                        )
                    }
                >
                    {orders.data.map((order) => {
                        const isCancelled = order.status === 'cancelled';
                        const left = unpaid(order);

                        return (
                            <li key={order.id}>
                                <Link
                                    href={show(order.id)}
                                    className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-muted/60 md:px-6"
                                >
                                    <ClaimTag
                                        number={order.number}
                                        className={cn(
                                            isCancelled && 'opacity-40',
                                        )}
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium">
                                            {order.customer.name}
                                        </span>
                                        <span className="block text-sm text-muted-foreground">
                                            {order.items
                                                .map(itemText)
                                                .join(' · ')}
                                        </span>
                                        {order.claimed_at && !isCancelled && (
                                            <span className="block text-sm text-muted-foreground first-letter:uppercase">
                                                {when(order.claimed_at)}
                                            </span>
                                        )}
                                    </span>
                                    <span className="grid shrink-0 justify-items-end gap-1">
                                        <span
                                            className={cn(
                                                'text-lg leading-6 font-medium tabular-nums',
                                                isCancelled &&
                                                    'text-muted-foreground line-through',
                                            )}
                                        >
                                            {peso(order.total)}
                                        </span>
                                        {isCancelled ? (
                                            <Badge variant="secondary">
                                                Cancelled
                                            </Badge>
                                        ) : (
                                            left > 0 && (
                                                <Badge variant="low">
                                                    {peso(left)} went to utang
                                                </Badge>
                                            )
                                        )}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ScrollList>
            </div>
        </>
    );
}
