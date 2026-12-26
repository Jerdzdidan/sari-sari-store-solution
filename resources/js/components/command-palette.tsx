import { router } from '@inertiajs/react';
import { Command } from 'cmdk';
import type { LucideIcon } from 'lucide-react';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DialogState } from '@/components/form-dialog';
import ProductTile from '@/components/product-tile';
import StockBadge from '@/components/stock-badge';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { search, show } from '@/routes/products';
import type { Product } from '@/types';

export type PaletteAction = {
    title: string;
    icon: LucideIcon;
    onSelect: () => void;
};

const itemStyle =
    'flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 text-base outline-none data-[selected=true]:bg-muted';
const groupStyle =
    '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-2 [&_[cmdk-group-heading]]:text-sm [&_[cmdk-group-heading]]:text-muted-foreground';

/** Search from any page: products, pages and the things you can do. */
export default function CommandPalette({
    open,
    onOpenChange,
    actions,
    hasProducts,
}: DialogState & { actions: PaletteAction[]; hasProducts: boolean }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                aria-describedby={undefined}
                className="gap-0 overflow-hidden p-0 sm:top-24 sm:max-w-2xl sm:translate-y-0 sm:p-0 [&>button]:hidden"
            >
                <DialogTitle className="sr-only">Search</DialogTitle>
                <Palette
                    actions={actions}
                    hasProducts={hasProducts}
                    onClose={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    );
}

function Palette({
    actions,
    hasProducts,
    onClose,
}: {
    actions: PaletteAction[];
    hasProducts: boolean;
    onClose: () => void;
}) {
    const [text, setText] = useState('');
    const [products, setProducts] = useState<Product[]>([]);
    const [selected, setSelected] = useState('');
    const query = text.trim();
    const matches = actions.filter(({ title }) =>
        title.toLowerCase().includes(query.toLowerCase()),
    );
    const found = query ? products : [];

    useEffect(() => {
        if (!query || !hasProducts) {
            return;
        }

        const request = new AbortController();
        const timer = window.setTimeout(() => {
            fetch(search.url({ query: { q: query } }), {
                headers: { Accept: 'application/json' },
                signal: request.signal,
            })
                .then((response) => (response.ok ? response.json() : []))
                .then((results: Product[]) => {
                    setProducts(results);

                    // Enter opens the best match, not the page that was first before it.
                    if (results.length > 0) {
                        setSelected(`product ${results[0].id}`);
                    }
                })
                // Stopped by the next letter, or no signal. The pages and actions still work.
                .catch(() => {});
        }, 150);

        return () => {
            window.clearTimeout(timer);
            request.abort();
        };
    }, [query, hasProducts]);

    return (
        <Command
            shouldFilter={false}
            label="Search"
            value={selected}
            onValueChange={setSelected}
        >
            <div className="flex items-center gap-3 border-b px-5">
                <Search className="size-5 shrink-0 text-muted-foreground" />
                <Command.Input
                    value={text}
                    onValueChange={setText}
                    placeholder={
                        hasProducts
                            ? 'Search products and actions'
                            : 'Search actions'
                    }
                    className="h-16 w-full bg-transparent text-lg outline-none placeholder:text-muted-foreground"
                />
                <kbd className="hidden sm:block">Esc</kbd>
            </div>
            <Command.List className="max-h-[min(28rem,60svh)] overflow-y-auto p-2">
                <Command.Empty className="px-3 py-12 text-center text-muted-foreground">
                    Nothing matches “{query}”
                </Command.Empty>
                {found.length > 0 && (
                    <Command.Group heading="Paninda" className={groupStyle}>
                        {found.map((product) => (
                            <Command.Item
                                key={product.id}
                                value={`product ${product.id}`}
                                onSelect={() => {
                                    onClose();
                                    router.visit(show(product.id));
                                }}
                                className={itemStyle}
                            >
                                <ProductTile name={product.name} small />
                                <span className="min-w-0 flex-1 truncate">
                                    {product.name}
                                </span>
                                <StockBadge {...product} />
                                <span className="w-12 text-right font-medium tabular-nums">
                                    {product.stock}
                                </span>
                            </Command.Item>
                        ))}
                    </Command.Group>
                )}
                {matches.length > 0 && (
                    <Command.Group heading="Go to or do" className={groupStyle}>
                        {matches.map(({ title, icon: Icon, onSelect }) => (
                            <Command.Item
                                key={title}
                                value={title}
                                onSelect={() => {
                                    onClose();
                                    onSelect();
                                }}
                                className={itemStyle}
                            >
                                <Icon className="size-5 shrink-0 text-muted-foreground" />
                                {title}
                            </Command.Item>
                        ))}
                    </Command.Group>
                )}
            </Command.List>
        </Command>
    );
}
