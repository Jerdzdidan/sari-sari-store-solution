import { Head } from '@inertiajs/react';
import Heading from '@/components/heading';
import StaffList, { AddAccount } from '@/components/staff-list';
import type { User } from '@/types';

export default function StaffIndex({ staff }: { staff: User[] }) {
    return (
        <>
            <Head title="Staff" />

            <Heading title="Staff" description="Everyone who can log in">
                <AddAccount />
            </Heading>

            <StaffList staff={staff} />
        </>
    );
}
