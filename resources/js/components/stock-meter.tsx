import { cn } from '@/lib/utils';
import type { Product } from '@/types';

/** How full the shelf is. The notch is the reorder level, a third of the way along. */
export default function StockMeter({
    stock,
    reorder_level,
    className,
}: Pick<Product, 'stock' | 'reorder_level'> & { className?: string }) {
    const full = reorder_level * 3;
    const filled = full ? Math.min(100, (stock / full) * 100) : 100;

    return (
        <span
            aria-hidden="true"
            className={cn(
                'relative block h-2 overflow-hidden rounded-full',
                stock === 0 ? 'bg-out' : 'bg-muted',
                className,
            )}
        >
            {stock > 0 && (
                <span
                    className={cn(
                        'block h-full rounded-full',
                        stock <= reorder_level ? 'bg-mango' : 'bg-flow-out',
                    )}
                    style={{ width: `${filled}%` }}
                />
            )}
            {reorder_level > 0 && (
                <span className="absolute inset-y-0 left-1/3 w-0.5 bg-card" />
            )}
        </span>
    );
}
