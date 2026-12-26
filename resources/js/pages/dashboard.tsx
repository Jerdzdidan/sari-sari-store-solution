import { Head, Link } from '@inertiajs/react';
import { Copy, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import EmptyState from '@/components/empty-state';
import type { FlowDay } from '@/components/flow-chart';
import FlowChart, { Swatch } from '@/components/flow-chart';
import Heading from '@/components/heading';
import MovementList from '@/components/movement-list';
import ProductTile from '@/components/product-tile';
import StockBadge from '@/components/stock-badge';
import StockDialog from '@/components/stock-dialog';
import StockMeter from '@/components/stock-meter';
import { Button } from '@/components/ui/button';
import { cn, peso } from '@/lib/utils';
import { dashboard, history } from '@/routes';
import { index, show } from '@/routes/products';
import type { Movement, Product } from '@/types';

type Props = {
    days: 7 | 30;
    flow: FlowDay[];
    /** Pieces that went out in the same number of days before these. */
    wentOutBefore: number;
    fastMovers: { id: number; name: string; total: number }[];
    productCount: number;
    restockCount: number;
    /** Only sent to an admin. */
    stockValue: number | null;
    restock: Product[];
    movements: Movement[];
};

const today = new Intl.DateTimeFormat('en-PH', { dateStyle: 'full' });

function comparison(now: number, before: number, days: number) {
    const difference = now - before;

    if (difference === 0) {
        return `Same as the ${days} days before`;
    }

    return `${Math.abs(difference)} ${difference > 0 ? 'more' : 'fewer'} than the ${days} days before`;
}

export default function Dashboard({
    days,
    flow,
    wentOutBefore,
    fastMovers,
    productCount,
    restockCount,
    stockValue,
    restock,
    movements,
}: Props) {
    const [restocking, setRestocking] = useState<Product | null>(null);
    const restockUrl = index({ query: { show: 'restock' } });
    const wentOut = flow.reduce((total, day) => total + day.out, 0);
    const cameIn = flow.reduce((total, day) => total + day.in, 0);

    async function copyList() {
        const list = restock.map(
            ({ name, stock }) => `${name} (${stock} left)`,
        );

        try {
            await navigator.clipboard.writeText(list.join('\n'));
            toast.success(
                'List copied. Paste it in a message to your supplier',
            );
        } catch {
            toast.error('Your browser did not allow copying');
        }
    }

    return (
        <>
            <Head title="Home" />

            <Heading
                title="Stock today"
                description={today.format(new Date())}
            />

            <div
                className={cn(
                    'mb-6 grid grid-cols-2 gap-4 md:gap-6',
                    stockValue !== null
                        ? '@4xl:grid-cols-4'
                        : '@4xl:grid-cols-3',
                )}
            >
                <Figure
                    label="To restock"
                    value={restockCount}
                    note={
                        restockCount > 0
                            ? 'Low or already out'
                            : 'Every shelf is fine'
                    }
                    href={restockUrl}
                    className={cn(
                        restockCount > 0 &&
                            'border-transparent bg-low text-low-foreground hover:bg-low',
                    )}
                />
                <Figure
                    label="Paninda"
                    value={productCount}
                    note="Products you sell"
                    href={index()}
                />
                <Figure
                    label="Went out"
                    value={wentOut.toLocaleString('en-PH')}
                    note={comparison(wentOut, wentOutBefore, days)}
                    className={cn(
                        stockValue === null && 'col-span-2 @4xl:col-span-1',
                    )}
                />
                {stockValue !== null && (
                    <Figure
                        label="Stock value"
                        // Whole pesos. Centavos do not matter in a total this size.
                        value={peso(Math.round(stockValue)).replace('.00', '')}
                        note="What your stock cost you"
                    />
                )}
            </div>

            <div className="mb-6 grid grid-cols-1 items-stretch gap-6 @4xl:grid-cols-3">
                <Panel
                    title="Stock movement"
                    className="@4xl:col-span-2"
                    action={
                        <nav
                            aria-label="Days in the chart"
                            className="flex gap-1 rounded-lg bg-muted p-1"
                        >
                            {([7, 30] as const).map((option) => (
                                <Link
                                    key={option}
                                    href={dashboard({
                                        query: { days: option },
                                    })}
                                    only={[
                                        'days',
                                        'flow',
                                        'wentOutBefore',
                                        'fastMovers',
                                    ]}
                                    preserveScroll
                                    preserveState
                                    replace
                                    aria-current={
                                        option === days ? 'true' : undefined
                                    }
                                    className="flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-xs"
                                >
                                    {option} days
                                </Link>
                            ))}
                        </nav>
                    }
                >
                    <div className="px-6 pb-6">
                        <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                            <span className="flex items-center gap-2">
                                <Swatch className="bg-flow-out" />
                                Went out, {wentOut.toLocaleString('en-PH')}
                            </span>
                            <span className="flex items-center gap-2">
                                <Swatch className="bg-flow-in" />
                                Came in, {cameIn.toLocaleString('en-PH')}
                            </span>
                        </div>
                        {wentOut + cameIn > 0 ? (
                            <FlowChart flow={flow} />
                        ) : (
                            <EmptyState
                                title={`Nothing went in or out in the last ${days} days`}
                            />
                        )}
                    </div>
                </Panel>

                <Panel title="Mabenta" note={`Most pieces out in ${days} days`}>
                    {fastMovers.length > 0 ? (
                        <ol className="grid grid-cols-1 gap-1 px-3 pb-4">
                            {fastMovers.map(({ id, name, total }) => (
                                <li key={id}>
                                    <Link
                                        href={show(id)}
                                        className="flex items-center gap-4 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted"
                                    >
                                        <ProductTile name={name} />
                                        <span className="min-w-0 flex-1">
                                            <span className="mb-2 flex justify-between gap-3">
                                                <span className="truncate font-medium">
                                                    {name}
                                                </span>
                                                <span className="shrink-0 font-medium tabular-nums">
                                                    {total}
                                                </span>
                                            </span>
                                            <span className="block h-1.5 rounded-full bg-muted">
                                                <span
                                                    className="block h-full rounded-full bg-flow-out"
                                                    style={{
                                                        width: `${(total / fastMovers[0].total) * 100}%`,
                                                    }}
                                                />
                                            </span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <EmptyState title="Your best sellers show here" />
                    )}
                </Panel>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-2">
                <Panel
                    title="To restock"
                    action={
                        restock.length > 0 && (
                            <div className="flex items-center gap-4">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void copyList()}
                                >
                                    <Copy />
                                    Copy list
                                </Button>
                                <SeeAll href={restockUrl} />
                            </div>
                        )
                    }
                >
                    {restock.length > 0 ? (
                        <ul className="divide-y border-t">
                            {restock.slice(0, 5).map((product) => (
                                <li
                                    key={product.id}
                                    className="flex items-center gap-4 px-6 py-4"
                                >
                                    <ProductTile name={product.name} />
                                    <div className="min-w-0 flex-1">
                                        <div className="mb-2 flex items-center justify-between gap-3">
                                            <Link
                                                href={show(product.id)}
                                                className="truncate font-medium underline-offset-4 hover:underline"
                                            >
                                                {product.name}
                                            </Link>
                                            <StockBadge {...product} />
                                        </div>
                                        <StockMeter {...product} />
                                        <p className="mt-2 text-sm text-muted-foreground">
                                            {product.stock} left, reorder at{' '}
                                            {product.reorder_level}
                                        </p>
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        aria-label={`Stock in ${product.name}`}
                                        title="Stock in"
                                        onClick={() => setRestocking(product)}
                                    >
                                        <Plus />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState
                            title={
                                productCount === 0
                                    ? 'Add your first products, and the ones running low show here'
                                    : 'Every product is above its reorder level'
                            }
                        >
                            {productCount === 0 && (
                                <Button asChild>
                                    <Link href={index()}>Go to Paninda</Link>
                                </Button>
                            )}
                        </EmptyState>
                    )}
                </Panel>

                <Panel
                    title="Latest changes"
                    action={movements.length > 0 && <SeeAll href={history()} />}
                >
                    {movements.length > 0 ? (
                        <ul className="divide-y border-t">
                            <MovementList movements={movements} />
                        </ul>
                    ) : (
                        <EmptyState title="No stock changes yet" />
                    )}
                </Panel>
            </div>

            {restocking && (
                <StockDialog
                    open
                    onOpenChange={() => setRestocking(null)}
                    product={restocking}
                    startWith="in"
                />
            )}
        </>
    );
}

type Href = { url: string; method: 'get' };

function Figure({
    label,
    value,
    note,
    href,
    className,
}: {
    label: string;
    value: ReactNode;
    note: string;
    href?: Href;
    className?: string;
}) {
    const style = cn(
        'grid content-start gap-3 rounded-2xl border bg-card p-5 transition-colors md:p-6',
        href && 'hover:bg-muted',
        className,
    );
    const content = (
        <>
            <span className="text-base font-medium">{label}</span>
            <span className="text-3xl leading-none font-medium tabular-nums lg:text-4xl">
                {value}
            </span>
            <span className="text-sm opacity-90">{note}</span>
        </>
    );

    return href ? (
        <Link href={href} className={style}>
            {content}
        </Link>
    ) : (
        <div className={style}>{content}</div>
    );
}

function Panel({
    title,
    note,
    action,
    className,
    children,
}: {
    title: string;
    note?: string;
    action?: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section
            className={cn(
                'overflow-hidden rounded-2xl border bg-card',
                className,
            )}
        >
            <div className="flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-4">
                <h2 className="text-xl font-medium">{title}</h2>
                {note && (
                    <p className="text-sm text-muted-foreground">{note}</p>
                )}
                {action}
            </div>
            {children}
        </section>
    );
}

function SeeAll({ href }: { href: Href }) {
    return (
        <Link
            href={href}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
            See all
        </Link>
    );
}
