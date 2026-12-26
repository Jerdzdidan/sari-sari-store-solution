import { InfiniteScroll } from '@inertiajs/react';
import type { ReactNode } from 'react';

/** A list that loads its next page while you scroll. `empty` shows when it has no items. */
export default function ScrollList({
    data,
    empty,
    children,
}: {
    data: string;
    empty: ReactNode;
    children: ReactNode;
}) {
    return (
        <InfiniteScroll
            data={data}
            preserveUrl
            as="ul"
            className="divide-y"
            loading={
                <p className="border-t py-4 text-center text-sm text-muted-foreground">
                    Loading
                </p>
            }
        >
            {children}
            {empty && <li>{empty}</li>}
        </InfiniteScroll>
    );
}
