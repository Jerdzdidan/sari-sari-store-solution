import { router } from '@inertiajs/react';
import { Archive, ArchiveRestore, Ellipsis, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { movementTypes } from '@/lib/movement-types';
import { destroy, restore } from '@/routes/products';
import type { MovementType, Product } from '@/types';

/** Everything you can do with a product, from its row. */
export default function ProductMenu({
    product,
    isAdmin,
    onStock,
    onEdit,
}: {
    product: Product;
    isAdmin: boolean;
    onStock: (type: MovementType) => void;
    onEdit: () => void;
}) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`More for ${product.name}`}
                    className="text-muted-foreground"
                >
                    <Ellipsis className="size-5" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {product.is_active &&
                    (['out', 'in', 'adjust'] as const).map((type) => {
                        const { label, icon: Icon } = movementTypes[type];

                        return (
                            <DropdownMenuItem
                                key={type}
                                onSelect={() => onStock(type)}
                            >
                                <Icon />
                                {label}
                            </DropdownMenuItem>
                        );
                    })}
                {isAdmin && (
                    <>
                        {product.is_active && <DropdownMenuSeparator />}
                        <DropdownMenuItem onSelect={onEdit}>
                            <Pencil />
                            Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onSelect={() =>
                                router.visit(
                                    product.is_active
                                        ? destroy(product.id)
                                        : restore(product.id),
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {product.is_active ? (
                                <Archive />
                            ) : (
                                <ArchiveRestore />
                            )}
                            {product.is_active ? 'Archive' : 'Restore'}
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
