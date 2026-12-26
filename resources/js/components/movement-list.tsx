import { Link } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { movementTypes } from '@/lib/movement-types';
import { cn } from '@/lib/utils';
import { show } from '@/routes/products';
import type { Movement } from '@/types';

const day = new Intl.DateTimeFormat('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
});
const time = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
});
const change = new Intl.NumberFormat('en-PH', {
    signDisplay: 'exceptZero',
    useGrouping: false,
});

const iconStyles = {
    in: 'bg-low text-low-foreground',
    out: 'bg-primary/10 text-primary',
    adjust: 'bg-muted text-muted-foreground',
};

function dayLabel(date: string) {
    const label = day.format(new Date(date));

    return label === day.format(new Date()) ? 'Today' : label;
}

/**
 * List items, newest first, with a heading at the start of each day.
 * `wide` gives the reason, person and time a column each on a desktop.
 */
export default function MovementList({
    movements,
    wide = false,
}: {
    movements: Movement[];
    wide?: boolean;
}) {
    return movements.map((movement, index) => {
        const { label, icon: Icon } = movementTypes[movement.type];
        const { product } = movement;
        const reason = movement.reason ?? label;
        const today = dayLabel(movement.created_at);
        const startsDay =
            index === 0 || dayLabel(movements[index - 1].created_at) !== today;
        const isUndone = movement.undone_at !== null;
        const madeAt = time.format(new Date(movement.created_at));

        return (
            <li key={movement.id}>
                {startsDay && (
                    <h3 className="border-b bg-muted px-6 py-3 text-sm font-medium text-muted-foreground">
                        {today}
                    </h3>
                )}
                <div
                    className={cn(
                        'flex items-center gap-4 px-5 py-4 md:px-6',
                        isUndone && 'text-muted-foreground',
                    )}
                >
                    <span
                        className={cn(
                            'grid size-10 shrink-0 place-items-center rounded-full',
                            iconStyles[isUndone ? 'adjust' : movement.type],
                        )}
                    >
                        <Icon aria-label={label} className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                        {product ? (
                            <Link
                                href={show(product.id)}
                                className="block font-medium underline-offset-4 hover:underline"
                            >
                                {product.name}
                            </Link>
                        ) : (
                            <p className="font-medium">{reason}</p>
                        )}
                        <p
                            className={cn(
                                'text-sm text-muted-foreground',
                                wide && '@4xl:hidden',
                            )}
                        >
                            {product && `${reason} · `}
                            {movement.user.name} · {madeAt}
                        </p>
                    </div>
                    {wide && (
                        <div className="hidden flex-1 grid-cols-[1fr_1fr_5.5rem] gap-4 text-sm text-muted-foreground @4xl:grid">
                            <span>{reason}</span>
                            <span>{movement.user.name}</span>
                            <span className="text-right tabular-nums">
                                {madeAt}
                            </span>
                        </div>
                    )}
                    <div className="w-20 text-right tabular-nums">
                        <p
                            className={cn(
                                'text-lg leading-6 font-medium',
                                isUndone && 'line-through',
                            )}
                        >
                            {change.format(movement.quantity_change)}
                        </p>
                        {isUndone ? (
                            <Badge variant="secondary">Undone</Badge>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {movement.stock_after} left
                            </p>
                        )}
                    </div>
                </div>
            </li>
        );
    });
}
