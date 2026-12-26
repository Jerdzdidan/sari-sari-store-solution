import { Head } from '@inertiajs/react';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import MovementList from '@/components/movement-list';
import ScrollList from '@/components/scroll-list';
import { SwitchLinks } from '@/components/switch';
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

            <SwitchLinks
                label="Filter history"
                className="mb-6 md:w-fit"
                options={filters.map(({ title, value }) => ({
                    title,
                    href: history({ query: { type: value ?? undefined } }),
                    isCurrent: value === type,
                }))}
            />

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
