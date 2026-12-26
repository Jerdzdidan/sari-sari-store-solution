import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Minus, Plus, Search } from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import ProductDialog from '@/components/product-dialog';
import ProductMenu from '@/components/product-menu';
import ProductTile from '@/components/product-tile';
import ScrollList from '@/components/scroll-list';
import StockBadge from '@/components/stock-badge';
import StockDialog from '@/components/stock-dialog';
import StockMeter from '@/components/stock-meter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn, peso } from '@/lib/utils';
import { index, show } from '@/routes/products';
import type { MovementType, Paginated, Product } from '@/types';

type Filters = {
    search: string;
    show: string;
    sort: string;
    direction: 'asc' | 'desc';
};

type Props = {
    products: Paginated<Product>;
    filters: Filters;
};

type OpenDialog =
    | { name: 'add' }
    | { name: 'edit'; product: Product }
    | { name: 'stock'; product: Product; type: MovementType };

const columns =
    'grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 px-4 md:gap-x-4 md:px-6 @4xl:grid-cols-[minmax(0,1fr)_6rem_7rem_11rem_8.5rem] @4xl:gap-x-6';
const reload = {
    only: ['products', 'filters', 'restockCount'],
    reset: ['products'],
};

export default function ProductsIndex({ products, filters }: Props) {
    const isAdmin = usePage().props.auth.user.role === 'admin';
    const [dialog, setDialog] = useState<OpenDialog | null>(null);
    const timer = useRef<number>(undefined);
    const close = () => setDialog(null);

    // A search still waiting would cancel the page you just opened, so drop it.
    useEffect(() => {
        const cancel = () => window.clearTimeout(timer.current);
        const stopListening = router.on('start', cancel);

        return () => {
            stopListening();
            cancel();
        };
    }, []);

    function change(changes: Partial<Filters>) {
        const next = { ...filters, ...changes };

        router.visit(
            index({
                query: {
                    show: next.show || undefined,
                    search: next.search || undefined,
                    sort: next.sort,
                    direction: next.direction,
                },
            }),
            { ...reload, preserveState: true, replace: true },
        );
    }

    function search({ target }: ChangeEvent<HTMLInputElement>) {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(
            () => change({ search: target.value }),
            250,
        );
    }

    return (
        <>
            <Head title="Paninda" />

            <Heading
                title="Paninda"
                description={`${products.total} ${products.total === 1 ? 'product' : 'products'}`}
            >
                {isAdmin && (
                    <Button onClick={() => setDialog({ name: 'add' })}>
                        <Plus />
                        Add product
                    </Button>
                )}
            </Heading>

            <div className="mb-6 flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center">
                <div className="relative md:w-96">
                    <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        type="search"
                        defaultValue={filters.search}
                        onChange={search}
                        placeholder="Name or SKU"
                        aria-label="Search products"
                        className="pl-12"
                    />
                </div>
                <nav
                    aria-label="Filter products"
                    className="flex gap-1 rounded-lg bg-muted p-1"
                >
                    <Filter title="All" value="" current={filters.show} />
                    <Filter
                        title="To restock"
                        value="restock"
                        current={filters.show}
                    />
                    {isAdmin && (
                        <Filter
                            title="Archived"
                            value="archived"
                            current={filters.show}
                        />
                    )}
                </nav>
                {/* The column headings sort on a wide screen. */}
                <label className="flex items-center gap-3 text-sm text-muted-foreground @4xl:hidden">
                    Sort by
                    <select
                        value={`${filters.sort} ${filters.direction}`}
                        onChange={({ target }) => {
                            const [sort, direction] = target.value.split(' ');

                            change({
                                sort,
                                direction: direction as Filters['direction'],
                            });
                        }}
                        className="h-11 flex-1 rounded-md border border-input bg-card px-3 text-base text-foreground"
                    >
                        <option value="name asc">Name, A to Z</option>
                        <option value="name desc">Name, Z to A</option>
                        <option value="stock asc">Lowest stock</option>
                        <option value="stock desc">Highest stock</option>
                        <option value="price asc">Lowest price</option>
                        <option value="price desc">Highest price</option>
                        <option value="reorder_level asc">
                            Lowest reorder level
                        </option>
                        <option value="reorder_level desc">
                            Highest reorder level
                        </option>
                    </select>
                </label>
            </div>

            <div className="overflow-hidden rounded-2xl border bg-card">
                <div
                    className={cn(
                        columns,
                        'hidden h-14 border-b bg-muted text-sm @4xl:grid',
                    )}
                >
                    {(
                        [
                            ['name', 'Product'],
                            ['price', 'Price'],
                            ['reorder_level', 'Reorder at'],
                            ['stock', 'In stock'],
                        ] as const
                    ).map(([sort, title]) => (
                        <SortButton
                            key={sort}
                            title={title}
                            direction={
                                filters.sort === sort ? filters.direction : null
                            }
                            isNumber={sort !== 'name' && sort !== 'stock'}
                            onSort={(direction) => change({ sort, direction })}
                        />
                    ))}
                </div>
                <ScrollList
                    data="products"
                    empty={
                        products.data.length === 0 && (
                            <EmptyState
                                title={
                                    filters.search
                                        ? `Nothing matches “${filters.search}”`
                                        : {
                                              '': 'Your products go on this shelf',
                                              restock:
                                                  'Every product is above its reorder level',
                                              archived:
                                                  'Products you stop selling go here',
                                          }[filters.show]!
                                }
                            >
                                {isAdmin &&
                                    !filters.search &&
                                    !filters.show && (
                                        <Button
                                            onClick={() =>
                                                setDialog({ name: 'add' })
                                            }
                                        >
                                            <Plus />
                                            Add product
                                        </Button>
                                    )}
                            </EmptyState>
                        )
                    }
                >
                    {products.data.map((product) => {
                        const openStock = (type: MovementType) =>
                            setDialog({ name: 'stock', product, type });

                        return (
                            <li
                                key={product.id}
                                className={cn(
                                    columns,
                                    'relative min-h-20 py-4 transition-colors hover:bg-muted/60',
                                )}
                            >
                                <div className="flex min-w-0 items-center gap-3 md:gap-4">
                                    <ProductTile name={product.name} />
                                    <div className="min-w-0">
                                        {/* The link covers the row. The buttons sit above it. */}
                                        <Link
                                            href={show(product.id)}
                                            className="block font-medium after:absolute after:inset-0"
                                        >
                                            {product.name}
                                        </Link>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                                            <span className="@4xl:hidden">
                                                {peso(product.price)}
                                            </span>
                                            <span className="hidden sm:inline">
                                                {product.sku}
                                            </span>
                                            <span className="@4xl:hidden">
                                                <StockBadge {...product} />
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <span className="hidden text-right tabular-nums @4xl:block">
                                    {peso(product.price)}
                                </span>
                                <span className="hidden text-right text-muted-foreground tabular-nums @4xl:block">
                                    {product.reorder_level}
                                </span>
                                <div className="@4xl:grid @4xl:grid-cols-[3.5rem_1fr] @4xl:items-center @4xl:gap-3">
                                    <span className="text-2xl leading-8 font-medium tabular-nums">
                                        {product.stock}
                                    </span>
                                    <span className="hidden gap-1.5 @4xl:grid">
                                        <StockMeter {...product} />
                                        <StockBadge {...product} />
                                    </span>
                                </div>
                                <div className="relative z-1 flex justify-end gap-1">
                                    {product.is_active && (
                                        <>
                                            <QuickStock
                                                label="Stock out"
                                                name={product.name}
                                                icon={Minus}
                                                onClick={() => openStock('out')}
                                            />
                                            <QuickStock
                                                label="Stock in"
                                                name={product.name}
                                                icon={Plus}
                                                onClick={() => openStock('in')}
                                            />
                                        </>
                                    )}
                                    {(isAdmin || product.is_active) && (
                                        <ProductMenu
                                            product={product}
                                            isAdmin={isAdmin}
                                            onStock={openStock}
                                            onEdit={() =>
                                                setDialog({
                                                    name: 'edit',
                                                    product,
                                                })
                                            }
                                        />
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ScrollList>
            </div>

            {dialog?.name === 'stock' && (
                <StockDialog
                    open
                    onOpenChange={close}
                    product={dialog.product}
                    startWith={dialog.type}
                    reload={reload}
                />
            )}
            {(dialog?.name === 'add' || dialog?.name === 'edit') && (
                <ProductDialog
                    open
                    onOpenChange={close}
                    product={
                        dialog.name === 'edit' ? dialog.product : undefined
                    }
                    reload={reload}
                />
            )}
        </>
    );
}

function Filter({
    title,
    value,
    current,
}: {
    title: string;
    value: string;
    current: string;
}) {
    return (
        <Link
            href={index({ query: { show: value || undefined } })}
            aria-current={value === current ? 'page' : undefined}
            className="flex h-10 flex-1 items-center justify-center rounded-md px-4 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-xs"
        >
            {title}
        </Link>
    );
}

function SortButton({
    title,
    direction,
    isNumber,
    onSort,
}: {
    title: string;
    direction: Filters['direction'] | null;
    isNumber: boolean;
    onSort: (direction: Filters['direction']) => void;
}) {
    const Arrow = direction === 'desc' ? ArrowDown : ArrowUp;

    return (
        <button
            type="button"
            aria-label={`Sort by ${title.toLowerCase()}${direction ? `, now ${direction === 'asc' ? 'lowest' : 'highest'} first` : ''}`}
            onClick={() => onSort(direction === 'asc' ? 'desc' : 'asc')}
            className={cn(
                'group flex h-10 items-center gap-1.5 rounded-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
                direction && 'text-foreground',
                isNumber && 'flex-row-reverse',
            )}
        >
            {title}
            <Arrow
                className={cn(
                    'size-4 transition-opacity',
                    !direction && 'opacity-0 group-hover:opacity-60',
                )}
            />
        </button>
    );
}

function QuickStock({
    label,
    name,
    icon: Icon,
    onClick,
}: {
    label: string;
    name: string;
    icon: typeof Plus;
    onClick: () => void;
}) {
    return (
        <Button
            variant="ghost"
            size="icon"
            title={label}
            aria-label={`${label} ${name}`}
            onClick={onClick}
            className="hidden text-muted-foreground @4xl:inline-flex"
        >
            <Icon className="size-5" />
        </Button>
    );
}
