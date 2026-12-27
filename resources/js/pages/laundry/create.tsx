import { Form, Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import CustomerPicker from '@/components/customer-picker';
import DatePicker from '@/components/date-picker';
import EmptyState from '@/components/empty-state';
import Field from '@/components/field';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PayFields from '@/components/pay-fields';
import Stepper from '@/components/stepper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { addDays } from '@/lib/days';
import { itemText, lineCost } from '@/lib/laundry';
import { newRequestCode } from '@/lib/request-code';
import { peso } from '@/lib/utils';
import { index, store } from '@/routes/laundry';
import { index as pricesIndex } from '@/routes/laundry/prices';
import type { Customer, LaundryPrice } from '@/types';

type Props = {
    prices: LaundryPrice[];
    customers: Customer[];
    /** A day like 2026-12-26. */
    today: string;
};

/** Goes to the first mistake once it shows. It can be far above the button. */
function FirstMistake({ errors }: { errors: Record<string, string> }) {
    useEffect(() => {
        document.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
    }, [errors]);

    return null;
}

export default function NewOrder({ prices, customers, today }: Props) {
    const isAdmin = usePage().props.auth.user.role === 'admin';
    const [quantities, setQuantities] = useState<Record<number, string>>({});
    const [bags, setBags] = useState(1);
    const [day, setDay] = useState(addDays(today, 1));
    const [hour, setHour] = useState(17);
    const [requestCode] = useState(newRequestCode);
    const lines = prices
        .map((price) => ({ price, quantity: quantities[price.id] ?? '' }))
        .filter(({ quantity }) => Number(quantity) > 0)
        .map((line) => ({
            ...line,
            cost: lineCost(line.price, line.quantity),
        }));
    const total = lines.reduce((sum, { cost }) => sum + cost, 0) / 100;

    return (
        <>
            <Head title="New order" />

            <Heading
                title="New order"
                back={{ title: 'Labada', href: index() }}
            />

            {prices.length === 0 ? (
                <div className="rounded-2xl border bg-card">
                    <EmptyState
                        title={
                            isAdmin
                                ? 'Add your prices first, then take in laundry here'
                                : 'Ask your admin to add the prices first'
                        }
                    >
                        {isAdmin && (
                            <Button asChild>
                                <Link href={pricesIndex()}>Go to Prices</Link>
                            </Button>
                        )}
                    </EmptyState>
                </div>
            ) : (
                <Form
                    {...store.form()}
                    // A mistake keeps their place, a saved order opens at its number.
                    options={{ preserveScroll: 'errors' }}
                    className="grid grid-cols-1 items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_24rem]"
                >
                    {({ errors, processing }) => (
                        <>
                            <input
                                type="hidden"
                                name="request_code"
                                value={requestCode}
                            />
                            <FirstMistake errors={errors} />
                            <div className="grid grid-cols-1 gap-6">
                                <section className="grid gap-6 rounded-2xl border bg-card p-5 md:p-6">
                                    <h2 className="text-xl font-medium">
                                        Customer
                                    </h2>
                                    <CustomerPicker
                                        customers={customers}
                                        errors={errors}
                                    />
                                </section>

                                <section className="rounded-2xl border bg-card">
                                    <h2 className="border-b px-5 py-5 text-xl font-medium md:px-6">
                                        Services
                                    </h2>
                                    <ul className="divide-y">
                                        {prices.map((price) => (
                                            <Service
                                                key={price.id}
                                                price={price}
                                                quantity={
                                                    quantities[price.id] ?? ''
                                                }
                                                onChange={(quantity) =>
                                                    setQuantities(
                                                        (current) => ({
                                                            ...current,
                                                            [price.id]:
                                                                quantity,
                                                        }),
                                                    )
                                                }
                                            />
                                        ))}
                                    </ul>
                                </section>

                                <section className="grid gap-6 rounded-2xl border bg-card p-5 md:p-6">
                                    <div className="flex items-center justify-between gap-4">
                                        <span className="font-medium">
                                            Bags
                                        </span>
                                        <Stepper
                                            label="bag"
                                            value={bags}
                                            min={1}
                                            max={99}
                                            onChange={setBags}
                                        />
                                        <input
                                            type="hidden"
                                            name="bags"
                                            value={bags}
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <span
                                            aria-hidden="true"
                                            className="text-sm font-medium"
                                        >
                                            Ready by
                                        </span>
                                        <div className="flex flex-wrap gap-3">
                                            <DatePicker
                                                label="Ready by"
                                                value={day}
                                                today={today}
                                                min={today}
                                                max={addDays(today, 60)}
                                                onChange={setDay}
                                            />
                                            <select
                                                aria-label="Ready at"
                                                value={hour}
                                                onChange={({ target }) =>
                                                    setHour(
                                                        Number(target.value),
                                                    )
                                                }
                                                className="h-10 rounded-md border border-input bg-card px-3 text-base"
                                            >
                                                {Array.from(
                                                    { length: 24 },
                                                    (_, value) => (
                                                        <option
                                                            key={value}
                                                            value={value}
                                                        >
                                                            {value % 12 || 12}
                                                            :00{' '}
                                                            {value < 12
                                                                ? 'AM'
                                                                : 'PM'}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </div>
                                        <input
                                            type="hidden"
                                            name="due_at"
                                            value={`${day} ${String(hour).padStart(2, '0')}:00`}
                                        />
                                        <InputError message={errors.due_at} />
                                    </div>
                                    <Field
                                        label="Note"
                                        name="note"
                                        maxLength={255}
                                        autoComplete="off"
                                        placeholder="Stain on the white polo"
                                        hint="Stains, a missing button, or no bleach"
                                        error={errors.note}
                                    />
                                </section>
                            </div>

                            <section
                                aria-label="What it costs"
                                className="grid gap-6 rounded-2xl border bg-card p-5 md:p-6 @4xl:sticky @4xl:top-6 @4xl:max-h-[calc(100svh-3rem)] @4xl:overflow-y-auto"
                            >
                                {lines.length > 0 && (
                                    <ul className="grid gap-3">
                                        {lines.map(
                                            (
                                                { price, quantity, cost },
                                                number,
                                            ) => (
                                                <li
                                                    key={price.id}
                                                    className="flex justify-between gap-4"
                                                >
                                                    <span>
                                                        {itemText({
                                                            ...price,
                                                            quantity,
                                                        })}
                                                        {Number(quantity) <
                                                            Number(
                                                                price.minimum,
                                                            ) && (
                                                            <span className="block text-sm text-muted-foreground">
                                                                Charged as{' '}
                                                                {Number(
                                                                    price.minimum,
                                                                )}{' '}
                                                                kg
                                                            </span>
                                                        )}
                                                    </span>
                                                    <span className="tabular-nums">
                                                        {peso(cost / 100)}
                                                    </span>
                                                    <input
                                                        type="hidden"
                                                        name={`items[${number}][price_id]`}
                                                        value={price.id}
                                                    />
                                                    <input
                                                        type="hidden"
                                                        name={`items[${number}][quantity]`}
                                                        value={quantity}
                                                    />
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                )}
                                <div className="flex items-baseline justify-between gap-4">
                                    <span className="text-lg font-medium">
                                        Total
                                    </span>
                                    <output className="text-4xl leading-none font-medium tabular-nums">
                                        {peso(total)}
                                    </output>
                                    <input
                                        type="hidden"
                                        name="total"
                                        value={total}
                                    />
                                </div>
                                {total > 0 && (
                                    <PayFields
                                        due={total}
                                        later="Pays later"
                                        errors={errors}
                                    />
                                )}
                                <InputError
                                    message={errors.items ?? errors.total}
                                />
                                <Button
                                    type="submit"
                                    disabled={processing || lines.length === 0}
                                    className="h-13 text-base"
                                >
                                    {processing && <Spinner />}
                                    Save order
                                </Button>
                            </section>
                        </>
                    )}
                </Form>
            )}
        </>
    );
}

function Service({
    price,
    quantity,
    onChange,
}: {
    price: LaundryPrice;
    quantity: string;
    onChange: (quantity: string) => void;
}) {
    return (
        <li className="flex items-center gap-4 px-5 py-4 md:px-6">
            <div className="min-w-0 flex-1">
                <p className="font-medium">{price.name}</p>
                <p className="text-sm text-muted-foreground tabular-nums">
                    {peso(price.price)} per {price.unit}
                    {Number(price.minimum) > 0 &&
                        `, at least ${Number(price.minimum)} kg`}
                </p>
            </div>
            {price.unit === 'kilo' ? (
                <label className="flex shrink-0 items-center gap-2">
                    <span className="sr-only">Kilos of {price.name}</span>
                    <Input
                        type="number"
                        inputMode="decimal"
                        min={0.01}
                        max={1000}
                        step="0.01"
                        value={quantity}
                        onChange={({ target }) => onChange(target.value)}
                        placeholder="0"
                        className="w-24 text-right tabular-nums"
                    />
                    <span aria-hidden="true">kg</span>
                </label>
            ) : (
                <Stepper
                    label={price.name}
                    value={Number(quantity)}
                    max={1000}
                    onChange={(count) => onChange(String(count))}
                />
            )}
        </li>
    );
}
