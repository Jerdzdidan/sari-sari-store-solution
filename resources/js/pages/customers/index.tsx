import { Head, Link } from '@inertiajs/react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import CustomerDialog from '@/components/customer-dialog';
import EmptyState from '@/components/empty-state';
import Heading from '@/components/heading';
import Initials from '@/components/initials';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn, peso } from '@/lib/utils';
import { show } from '@/routes/customers';
import type { Customer } from '@/types';

export default function Customers({ customers }: { customers: Customer[] }) {
    const [isAdding, setIsAdding] = useState(false);
    const [text, setText] = useState('');
    const owing = customers.filter(({ balance }) => Number(balance) > 0);
    const owed = owing.reduce((sum, { balance }) => sum + Number(balance), 0);
    const shown = customers.filter(({ name }) =>
        name.toLowerCase().includes(text.trim().toLowerCase()),
    );

    return (
        <>
            <Head title="Utang" />

            <Heading
                title="Utang"
                description={
                    owing.length > 0
                        ? `${owing.length} ${owing.length === 1 ? 'customer owes' : 'customers owe'} you ${peso(owed)}`
                        : 'Nobody owes you anything'
                }
            >
                <Button onClick={() => setIsAdding(true)}>
                    <Plus />
                    Add customer
                </Button>
            </Heading>

            {customers.length > 0 && (
                <div className="relative mb-6 md:w-96">
                    <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        type="search"
                        value={text}
                        onChange={({ target }) => setText(target.value)}
                        placeholder="Name"
                        aria-label="Search customers"
                        className="pl-12"
                    />
                </div>
            )}

            <div className="overflow-hidden rounded-2xl border bg-card">
                {shown.length > 0 ? (
                    <ul className="divide-y">
                        {shown.map((customer) => {
                            const balance = Number(customer.balance);

                            return (
                                <li key={customer.id}>
                                    <Link
                                        href={show(customer.id)}
                                        className="flex min-h-20 items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/60 md:px-6"
                                    >
                                        <Initials name={customer.name} />
                                        <span className="min-w-0 flex-1 font-medium">
                                            {customer.name}
                                        </span>
                                        <span
                                            className={cn(
                                                'text-lg font-medium tabular-nums',
                                                balance <= 0 &&
                                                    'text-base font-normal text-muted-foreground',
                                            )}
                                        >
                                            {balance > 0
                                                ? peso(balance)
                                                : balance < 0
                                                  ? `Paid ${peso(-balance)} too much`
                                                  : 'Paid'}
                                        </span>
                                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                ) : (
                    <EmptyState
                        title={
                            customers.length === 0
                                ? 'Copy your utang notebook here, one customer at a time'
                                : `Nobody matches “${text}”`
                        }
                    />
                )}
            </div>

            <CustomerDialog open={isAdding} onOpenChange={setIsAdding} />
        </>
    );
}
