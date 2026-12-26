import { Head, Link } from '@inertiajs/react';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import MovementList from '@/components/movement-list';
import ScrollList from '@/components/scroll-list';
import { movementTypes } from '@/lib/movement-types';
import { history } from '@/routes';
import type { Movement, MovementType, Paginated } from '@/types';

type Props = {
    type: MovementType | null;
    movements: Paginated<Movement>;
};

const filters = [
    { title: 'All', value: null },
    { title: movementTypes.out.label, value: 'out' },
    { title: movementTypes.in.label, value: 'in' },
    { title: 'Counts', value: 'adjust' },
];

export default function History({ type, movements }: Props) {
    return (
        <>
            <Head title="History" />

            <Heading
                title="History"
                description="Every stock change, with who made it and why"
            />

            <nav
                aria-label="Filter history"
                className="mb-6 flex gap-1 rounded-lg bg-muted p-1 md:w-fit"
            >
                {filters.map(({ title, value }) => (
                    <Link
                        key={title}
                        href={history({ query: { type: value ?? undefined } })}
                        aria-current={value === type ? 'page' : undefined}
                        className="flex h-10 flex-1 items-center justify-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-xs md:px-5"
                    >
                        {title}
                    </Link>
                ))}
            </nav>

            <div className="overflow-hidden rounded-2xl border bg-card">
                <ScrollList
                    data="movements"
                    empty={
                        movements.data.length === 0 && (
                            <EmptyState title="No stock changes here yet" />
                        )
                    }
                >
                    <MovementList movements={movements.data} wide />
                </ScrollList>
            </div>
        </>
    );
}
