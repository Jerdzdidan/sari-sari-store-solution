import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import MovementList from '@/components/movement-list';
import ProductDialog from '@/components/product-dialog';
import ProductTile from '@/components/product-tile';
import ScrollList from '@/components/scroll-list';
import StockBadge from '@/components/stock-badge';
import StockDialog from '@/components/stock-dialog';
import StockMeter from '@/components/stock-meter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { movementTypes } from '@/lib/movement-types';
import { peso } from '@/lib/utils';
import { destroy, index, restore } from '@/routes/products';
import type { Movement, MovementType, Paginated, Product } from '@/types';

type Props = {
    product: Product;
    movements: Paginated<Movement>;
};

// "reset" alone would load only the history and leave the old stock on screen.
const reload = {
    only: ['product', 'movements', 'restockCount'],
    reset: ['movements'],
};

export default function ProductShow({ product, movements }: Props) {
    const isAdmin = usePage().props.auth.user.role === 'admin';
    const [dialog, setDialog] = useState<MovementType | 'edit' | null>(null);
    const close = () => setDialog(null);
    const profit = Number(product.price) - Number(product.cost);
    const details = [
        ['Price', peso(product.price)],
        product.cost && ['Cost', peso(product.cost)],
        product.cost && ['You earn on each', peso(profit)],
        ['Reorder level', product.reorder_level],
        ['SKU or barcode', product.sku ?? 'None'],
    ].filter(Boolean) as [string, string | number][];

    return (
        <>
            <Head title={product.name} />

            <Heading
                title={product.name}
                back={{ title: 'Paninda', href: index() }}
            >
                {isAdmin && (
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setDialog('edit')}
                        >
                            Edit
                        </Button>
                        <Button variant="outline" asChild>
                            {product.is_active ? (
                                <Link
                                    href={destroy(product.id)}
                                    as="button"
                                    preserveScroll
                                >
                                    Archive
                                </Link>
                            ) : (
                                <Link
                                    href={restore(product.id)}
                                    as="button"
                                    preserveScroll
                                >
                                    Restore
                                </Link>
                            )}
                        </Button>
                    </>
                )}
            </Heading>

            <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div className="grid gap-6">
                    <section className="rounded-2xl border bg-card p-6 lg:p-8">
                        <div className="mb-6 flex items-start justify-between gap-4">
                            <div className="grid gap-3">
                                <h2 className="font-medium text-muted-foreground">
                                    In stock
                                </h2>
                                <p className="text-7xl leading-none font-medium tabular-nums">
                                    {product.stock}
                                </p>
                            </div>
                            <ProductTile name={product.name} />
                        </div>
                        <StockMeter {...product} className="mb-3 h-3" />
                        <div className="mb-8 flex min-h-6 items-center justify-between gap-4 text-sm text-muted-foreground">
                            Reorder at {product.reorder_level}
                            {product.is_active ? (
                                <StockBadge {...product} />
                            ) : (
                                <Badge variant="secondary">Archived</Badge>
                            )}
                        </div>
                        {product.is_active ? (
                            <div className="grid grid-cols-3 gap-3">
                                {(['out', 'in', 'adjust'] as const).map(
                                    (type) => {
                                        const { label, icon: Icon } =
                                            movementTypes[type];

                                        return (
                                            <Button
                                                key={type}
                                                variant={
                                                    // Nothing can go out of an empty shelf.
                                                    type ===
                                                    (product.stock > 0
                                                        ? 'out'
                                                        : 'in')
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() => setDialog(type)}
                                                className="h-auto flex-col gap-1.5 px-2 py-3 has-[>svg]:px-2"
                                            >
                                                <Icon className="size-5" />
                                                {label}
                                            </Button>
                                        );
                                    },
                                )}
                            </div>
                        ) : (
                            <p className="text-muted-foreground">
                                Restore this product to change its stock
                            </p>
                        )}
                    </section>

                    <section className="rounded-2xl border bg-card px-6 py-3 lg:px-8">
                        <h2 className="sr-only">Details</h2>
                        <dl className="divide-y">
                            {details.map(([title, value]) => (
                                <div
                                    key={title}
                                    className="flex justify-between gap-4 py-4"
                                >
                                    <dt className="text-muted-foreground">
                                        {title}
                                    </dt>
                                    <dd className="text-right font-medium tabular-nums">
                                        {value}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                </div>

                <section className="overflow-hidden rounded-2xl border bg-card">
                    <h2 className="border-b px-6 py-6 text-xl leading-7 font-medium">
                        History
                    </h2>
                    <ScrollList
                        data="movements"
                        empty={
                            movements.data.length === 0 && (
                                <EmptyState title="No stock changes yet" />
                            )
                        }
                    >
                        <MovementList movements={movements.data} />
                    </ScrollList>
                </section>
            </div>

            {dialog === 'edit' && (
                <ProductDialog
                    open
                    onOpenChange={close}
                    product={product}
                    reload={{ only: ['product', 'restockCount'] }}
                />
            )}
            {dialog && dialog !== 'edit' && (
                <StockDialog
                    open
                    onOpenChange={close}
                    product={product}
                    startWith={dialog}
                    reload={reload}
                />
            )}
        </>
    );
}
