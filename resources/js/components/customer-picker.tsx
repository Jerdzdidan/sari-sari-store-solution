import { useState } from 'react';
import Field from '@/components/field';
import Initials from '@/components/initials';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { peso } from '@/lib/utils';
import type { Customer } from '@/types';

/** Finds someone on the list while you type. A name that is not on it becomes a new customer. */
export default function CustomerPicker({
    customers,
    errors,
}: {
    customers: Customer[];
    errors: Record<string, string>;
}) {
    const [text, setText] = useState('');
    const [chosen, setChosen] = useState<Customer | null>(null);
    const query = text.trim().toLowerCase();
    const matches = query
        ? customers
              .filter(
                  ({ name, mobile }) =>
                      name.toLowerCase().includes(query) ||
                      mobile?.includes(query),
              )
              .slice(0, 5)
        : [];

    return (
        <div className="grid gap-6">
            {chosen ? (
                <div className="flex items-center gap-4 rounded-lg border p-4">
                    <Initials name={chosen.name} />
                    <div className="min-w-0 flex-1">
                        <p className="font-medium">{chosen.name}</p>
                        {Number(chosen.balance) > 0 && (
                            <p className="text-sm text-muted-foreground">
                                Owes you {peso(chosen.balance)}
                            </p>
                        )}
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        // Keeps the place of a keyboard user, whose button on the list is gone now.
                        autoFocus
                        onClick={() => setChosen(null)}
                    >
                        Change
                    </Button>
                    <input type="hidden" name="customer_id" value={chosen.id} />
                </div>
            ) : (
                <div className="grid gap-2">
                    <Field
                        label="Name"
                        name="customer_name"
                        value={text}
                        onChange={({ target }) => setText(target.value)}
                        placeholder="Maria Santos"
                        maxLength={255}
                        autoComplete="off"
                        // Only after "Change". On a new page it would open the keyboard of a phone.
                        autoFocus={text !== ''}
                        required
                        error={errors.customer_name}
                    />
                    {matches.length > 0 && (
                        <ul
                            aria-label="Already on your list"
                            className="divide-y overflow-hidden rounded-lg border"
                        >
                            {matches.map((customer) => (
                                <li key={customer.id}>
                                    <button
                                        type="button"
                                        onClick={() => setChosen(customer)}
                                        className="flex w-full items-center gap-3 px-4 py-3 text-left -outline-offset-2 transition-colors hover:bg-muted"
                                    >
                                        <Initials name={customer.name} />
                                        <span className="min-w-0 flex-1 font-medium">
                                            {customer.name}
                                        </span>
                                        <span className="text-sm text-muted-foreground tabular-nums">
                                            {customer.mobile}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
            <InputError message={errors.customer_id} />
            <Field
                // Starts again with the number of the person you choose.
                key={chosen?.id}
                label="Mobile number"
                name="mobile"
                type="tel"
                defaultValue={chosen?.mobile ?? ''}
                placeholder="0917 123 4567"
                maxLength={20}
                autoComplete="off"
                hint="To text them when it is ready. You can leave it empty"
                error={errors.mobile}
            />
        </div>
    );
}
