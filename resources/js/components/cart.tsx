import { router } from '@inertiajs/react';
import { Minus, Plus } from 'lucide-react';
import type { SubmitEvent } from 'react';
import { useState } from 'react';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { peso } from '@/lib/utils';
import { store } from '@/routes/sales';
import type { Customer, Product } from '@/types';

export type CartLine = { product: Product; quantity: number };

/** Adds up in whole centavos, because adding decimals is not exact. */
export function cartTotal(lines: CartLine[]) {
    const centavos = lines.reduce(
        (total, { product, quantity }) =>
            total + Math.round(Number(product.price) * 100) * quantity,
        0,
    );

    return centavos / 100;
}

/** What someone is buying, and how they pay. */
export default function Cart({
    lines,
    customers,
    onChange,
    onSaved,
}: {
    lines: CartLine[];
    customers: Customer[];
    onChange: (product: Product, quantity: number) => void;
    onSaved: () => void;
}) {
    const [isUtang, setIsUtang] = useState(false);
    // The id of a customer, or "new" for someone who is not on the list.
    const [who, setWho] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);
    const total = cartTotal(lines);
    const isNew = isUtang && (who === 'new' || customers.length === 0);

    function save(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        const name = new FormData(event.currentTarget).get('customer_name');

        router.post(
            store.url(),
            {
                items: lines.map(({ product, quantity }) => ({
                    product_id: product.id,
                    quantity,
                })),
                total,
                is_utang: isUtang,
                customer_id: isUtang && !isNew ? who : null,
                customer_name: isNew ? name : null,
            },
            {
                preserveScroll: true,
                onStart: () => setIsSaving(true),
                onFinish: () => setIsSaving(false),
                onError: setErrors,
                onSuccess: () => {
                    setErrors({});
                    setIsUtang(false);
                    setWho('');
                    onSaved();
                },
            },
        );
    }

    return (
        <form onSubmit={save} className="grid grid-cols-1 gap-6">
            <ul className="-my-3 divide-y">
                {lines.map(({ product, quantity }) => (
                    <li
                        key={product.id}
                        className="flex items-center gap-3 py-3"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="font-medium">{product.name}</p>
                            <p className="text-sm text-muted-foreground tabular-nums">
                                {quantity} × {peso(product.price)}
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`One less ${product.name}`}
                            onClick={() => onChange(product, quantity - 1)}
                        >
                            <Minus />
                        </Button>
                        <span className="w-6 text-center text-lg font-medium tabular-nums">
                            {quantity}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`One more ${product.name}`}
                            disabled={quantity >= product.stock}
                            onClick={() => onChange(product, quantity + 1)}
                        >
                            <Plus />
                        </Button>
                    </li>
                ))}
            </ul>

            <div className="flex items-baseline justify-between gap-4 border-t pt-5">
                <span className="text-lg font-medium">Total</span>
                <output className="text-4xl leading-none font-medium tabular-nums">
                    {peso(total)}
                </output>
            </div>

            <fieldset className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                <legend className="sr-only">How they pay</legend>
                {[
                    { title: 'Cash', value: false },
                    { title: 'Utang', value: true },
                ].map(({ title, value }) => (
                    <label
                        key={title}
                        className="flex h-11 cursor-pointer items-center justify-center rounded-md font-medium text-muted-foreground transition-colors hover:text-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                    >
                        <input
                            type="radio"
                            name="how"
                            checked={isUtang === value}
                            onChange={() => setIsUtang(value)}
                            className="sr-only"
                        />
                        {title}
                    </label>
                ))}
            </fieldset>

            {isUtang && customers.length > 0 && (
                <div className="grid gap-2">
                    <Label htmlFor="customer_id">Who will pay later</Label>
                    <select
                        id="customer_id"
                        value={who}
                        onChange={({ target }) => setWho(target.value)}
                        required
                        className="h-12 rounded-md border border-input bg-card px-3 text-base"
                    >
                        <option value="">Choose a customer</option>
                        <option value="new">Someone new</option>
                        {customers.map(({ id, name, balance }) => (
                            <option key={id} value={id}>
                                {name}
                                {Number(balance) > 0 &&
                                    `, owes ${peso(balance)}`}
                            </option>
                        ))}
                    </select>
                    <InputError message={errors.customer_id} />
                </div>
            )}
            {isNew && (
                <Field
                    label="Name of the new customer"
                    name="customer_name"
                    maxLength={255}
                    autoComplete="off"
                    required
                    error={errors.customer_name}
                />
            )}

            <InputError message={errors.items ?? errors.total} />
            <Button
                type="submit"
                disabled={isSaving}
                className="h-13 text-base"
            >
                {isSaving && <Spinner />}
                {isUtang ? 'Save as utang' : 'Save cash sale'}
            </Button>
        </form>
    );
}
