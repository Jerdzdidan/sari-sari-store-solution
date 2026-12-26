import { Head } from '@inertiajs/react';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import Figure from '@/components/figure';
import Heading from '@/components/heading';
import StaffList, { AddAccount } from '@/components/staff-list';
import StoreDialog from '@/components/store-dialog';
import { Button } from '@/components/ui/button';
import { lastActive } from '@/lib/last-active';
import { peso } from '@/lib/utils';
import { index } from '@/routes/stores';
import type { Store, User } from '@/types';

type Props = { store: Store; staff: User[] };

export default function ShowStore({ store, staff }: Props) {
    const [isEditing, setIsEditing] = useState(false);

    return (
        <>
            <Head title={store.name} />

            <Heading
                title={store.name}
                description={lastActive(store.last_active_at)}
                back={{ title: 'Stores', href: index() }}
            >
                <Button variant="outline" onClick={() => setIsEditing(true)}>
                    <Pencil />
                    Edit
                </Button>
            </Heading>

            <div className="mb-10 grid grid-cols-2 gap-4 md:gap-6 @4xl:grid-cols-3">
                <Figure
                    label="Benta"
                    value={peso(store.sales_sum_total ?? 0)}
                    note="In the last 30 days"
                    className="col-span-2 @4xl:col-span-1"
                />
                <Figure
                    label="Sales"
                    value={store.sales_count.toLocaleString('en-PH')}
                    note="In the last 30 days"
                />
                <Figure
                    label="Paninda"
                    value={store.products_count}
                    note="Products they sell"
                />
            </div>

            <div className="mb-6 flex items-center justify-between gap-4">
                <h2 className="text-2xl font-medium">Accounts</h2>
                <AddAccount storeId={store.id} />
            </div>
            <StaffList staff={staff} />

            {isEditing && (
                <StoreDialog open onOpenChange={setIsEditing} store={store} />
            )}
        </>
    );
}
