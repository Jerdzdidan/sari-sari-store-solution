import { Badge } from '@/components/ui/badge';
import type { Product } from '@/types';

/** Says when a product is low or out. A product with enough stock gets no badge. */
export default function StockBadge({
    stock,
    reorder_level,
}: Pick<Product, 'stock' | 'reorder_level'>) {
    if (stock === 0) {
        return <Badge variant="out">Ubos na</Badge>;
    }

    return stock <= reorder_level ? (
        <Badge variant="low">Paubos na</Badge>
    ) : null;
}
