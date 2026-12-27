import { Head } from '@inertiajs/react';
import { Ellipsis, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import ConfirmDialog from '@/components/confirm-dialog';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import LaundryPriceDialog from '@/components/laundry-price-dialog';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { peso } from '@/lib/utils';
import { destroy } from '@/routes/laundry/prices';
import type { LaundryPrice } from '@/types';

export default function Prices({ prices }: { prices: LaundryPrice[] }) {
    const [dialog, setDialog] = useState<
        | { name: 'add' }
        | { name: 'edit' | 'delete'; price: LaundryPrice }
        | null
    >(null);
    const close = () => setDialog(null);

    return (
        <>
            <Head title="Prices" />

            <Heading title="Prices" description="What you charge for laundry">
                <Button onClick={() => setDialog({ name: 'add' })}>
                    <Plus />
                    Add price
                </Button>
            </Heading>

            <div className="rounded-2xl border bg-card">
                {prices.length > 0 ? (
                    <ul className="divide-y">
                        {prices.map((price) => (
                            <li
                                key={price.id}
                                className="flex items-center gap-4 px-5 py-4 md:px-6"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium">{price.name}</p>
                                    {Number(price.minimum) > 0 && (
                                        <p className="text-sm text-muted-foreground">
                                            At least {Number(price.minimum)} kg
                                        </p>
                                    )}
                                </div>
                                <p className="shrink-0 text-right">
                                    <span className="block text-lg leading-6 font-medium tabular-nums">
                                        {peso(price.price)}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        per {price.unit}
                                    </span>
                                </p>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`More for ${price.name}`}
                                            className="text-muted-foreground"
                                        >
                                            <Ellipsis className="size-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onSelect={() =>
                                                setDialog({
                                                    name: 'edit',
                                                    price,
                                                })
                                            }
                                        >
                                            <Pencil />
                                            Edit
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            variant="destructive"
                                            onSelect={() =>
                                                setDialog({
                                                    name: 'delete',
                                                    price,
                                                })
                                            }
                                        >
                                            <Trash2 />
                                            Delete
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <EmptyState title="Add what you wash and what it costs, like Wash dry fold per kilo" />
                )}
            </div>

            {dialog?.name === 'add' && (
                <LaundryPriceDialog open onOpenChange={close} />
            )}
            {dialog?.name === 'edit' && (
                <LaundryPriceDialog
                    open
                    onOpenChange={close}
                    price={dialog.price}
                />
            )}
            {dialog?.name === 'delete' && (
                <ConfirmDialog
                    title={`Delete ${dialog.price.name}`}
                    description="You can no longer choose it for a new order. Orders you already took in keep it."
                    label="Delete price"
                    action={destroy(dialog.price.id)}
                    onClose={close}
                />
            )}
        </>
    );
}
