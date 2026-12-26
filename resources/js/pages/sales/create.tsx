import { Head, Link } from '@inertiajs/react';
import { Minus, ReceiptText } from 'lucide-react';
import type { SubmitEvent } from 'react';
import { useState } from 'react';
import Cart, { cartTotal } from '@/components/cart';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import ProductTile from '@/components/product-tile';
import SearchBox from '@/components/search-box';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { newRequestCode } from '@/lib/request-code';
import { cn, peso } from '@/lib/utils';
import { index as productsIndex } from '@/routes/products';
import { index } from '@/routes/sales';
import type { Customer, Product } from '@/types';

type Props = { products: Product[]; customers: Customer[] };

export default function Sell({ products, customers }: Props) {
    const [quantities, setQuantities] = useState<Record<number, number>>({});
    const [text, setText] = useState('');
    const [isPaying, setIsPaying] = useState(false);
    // Kept here and not in the cart, because the cart goes away when its dialog closes.
    const [requestCode, setRequestCode] = useState(newRequestCode);
    const query = text.trim().toLowerCase();
    const shown = products.filter(
        ({ name, sku }) =>
            name.toLowerCase().includes(query) ||
            sku?.toLowerCase().includes(query),
    );
    const lines = products
        .map((product) => ({ product, quantity: quantities[product.id] ?? 0 }))
        .filter(({ quantity }) => quantity > 0);
    const pieces = lines.reduce((sum, { quantity }) => sum + quantity, 0);

    function change(product: Product, quantity: number) {
        setQuantities((current) => ({
            ...current,
            [product.id]: Math.max(0, Math.min(quantity, product.stock)),
        }));
    }

    /** A barcode scanner types the code and presses Enter. */
    function addMatch(event: SubmitEvent) {
        event.preventDefault();
        const match =
            products.find(({ sku }) => sku?.toLowerCase() === query) ??
            (shown.length === 1 ? shown[0] : undefined);

        if (match && query) {
            change(match, (quantities[match.id] ?? 0) + 1);
            setText('');
        }
    }

    function reset() {
        setQuantities({});
        setText('');
        setIsPaying(false);
        setRequestCode(newRequestCode());
    }

    const cart = (
        <Cart
            lines={lines}
            customers={customers}
            requestCode={requestCode}
            onChange={change}
            onSaved={reset}
        />
    );

    return (
        <>
            <Head title="Benta" />

            <Heading title="Benta" description="Tap what they are buying">
                <Button variant="outline" asChild>
                    <Link href={index()}>
                        <ReceiptText />
                        Sales today
                    </Link>
                </Button>
            </Heading>

            {products.length === 0 ? (
                <div className="rounded-2xl border bg-card">
                    <EmptyState title="Add products first, then sell them from here">
                        <Button asChild>
                            <Link href={productsIndex()}>Go to Paninda</Link>
                        </Button>
                    </EmptyState>
                </div>
            ) : (
                <div className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_24rem]">
                    <div>
                        <form onSubmit={addMatch} className="mb-4">
                            <SearchBox
                                value={text}
                                onChange={({ target }) => setText(target.value)}
                                placeholder="Name, SKU or barcode"
                                aria-label="Search products"
                                autoComplete="off"
                            />
                        </form>
                        <ul className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
                            {shown.map((product) => (
                                <SellItem
                                    key={product.id}
                                    product={product}
                                    quantity={quantities[product.id] ?? 0}
                                    onChange={change}
                                />
                            ))}
                        </ul>
                        {shown.length === 0 && (
                            <EmptyState title={`Nothing matches “${text}”`} />
                        )}
                    </div>

                    <section
                        aria-label="This sale"
                        className="sticky top-6 hidden max-h-[calc(100svh-3rem)] overflow-y-auto rounded-2xl border bg-card p-6 @4xl:block"
                    >
                        {pieces > 0 ? (
                            cart
                        ) : (
                            <EmptyState title="The sale shows here once you tap a product" />
                        )}
                    </section>

                    {/* Sits above the tabs of a phone. */}
                    {pieces > 0 && (
                        <Button
                            onClick={() => setIsPaying(true)}
                            className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] h-14 justify-between rounded-2xl px-6 text-base shadow-lg md:bottom-6 @4xl:hidden"
                        >
                            <span>
                                {pieces} {pieces === 1 ? 'piece' : 'pieces'}
                            </span>
                            <span className="text-lg tabular-nums">
                                Pay {peso(cartTotal(lines))}
                            </span>
                        </Button>
                    )}
                </div>
            )}

            <Dialog open={isPaying && pieces > 0} onOpenChange={setIsPaying}>
                <DialogContent aria-describedby={undefined}>
                    <DialogHeader>
                        <DialogTitle>This sale</DialogTitle>
                    </DialogHeader>
                    {cart}
                </DialogContent>
            </Dialog>
        </>
    );
}

function SellItem({
    product,
    quantity,
    onChange,
}: {
    product: Product;
    quantity: number;
    onChange: (product: Product, quantity: number) => void;
}) {
    const left = product.stock - quantity;

    return (
        <li
            className={cn(
                'relative flex items-center gap-4 rounded-2xl border bg-card p-4 transition-colors',
                quantity > 0 && 'border-primary',
                left > 0 ? 'hover:bg-muted' : 'text-muted-foreground',
            )}
        >
            <span className={cn(product.stock === 0 && 'opacity-40')}>
                <ProductTile name={product.name} />
            </span>
            {/* The button covers the card. Taking one off sits above it. */}
            <button
                type="button"
                disabled={left <= 0}
                aria-label={`Add ${product.name}`}
                onClick={() => onChange(product, quantity + 1)}
                className="min-w-0 flex-1 rounded-2xl text-left outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
            >
                <span className="block font-medium">{product.name}</span>
                <span className="text-sm text-muted-foreground tabular-nums">
                    {peso(product.price)}
                    {' · '}
                    {product.stock === 0 ? 'Ubos na' : `${left} left`}
                </span>
            </button>
            {quantity > 0 && (
                <>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label={`One less ${product.name}`}
                        onClick={() => onChange(product, quantity - 1)}
                        // The panel beside the products has this button too.
                        className="relative z-1 text-foreground @4xl:hidden"
                    >
                        <Minus />
                    </Button>
                    <span className="grid h-10 min-w-10 place-items-center rounded-md bg-primary px-2 text-lg font-medium text-primary-foreground tabular-nums">
                        {quantity}
                    </span>
                </>
            )}
        </li>
    );
}
