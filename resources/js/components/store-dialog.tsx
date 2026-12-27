import { useState } from 'react';
import DatePicker from '@/components/date-picker';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import InputError from '@/components/input-error';
import RadioCards from '@/components/radio-cards';
import { addMonths } from '@/lib/days';
import { passwordHint } from '@/lib/utils';
import { store as add, update } from '@/routes/stores';
import type { Store } from '@/types';

const types = [
    {
        value: 'sari-sari',
        title: 'Sari-sari store',
        description: 'Benta, stock and utang',
    },
    {
        value: 'laundry',
        title: 'Laundry shop',
        description: 'Orders with claim numbers, on top of benta and utang',
    },
];

/** Render this only while it is open, so it starts from the saved fee every time. */
export default function StoreDialog({
    store,
    today,
    ...state
}: DialogState & { store?: Store; today: string }) {
    const [fee, setFee] = useState(store?.monthly_fee ?? '');
    const firstDue = store?.due_on ?? addMonths(today, 1);
    const [dueOn, setDueOn] = useState(firstDue);

    return (
        <FormDialog
            {...state}
            title={store ? 'Edit store' : 'Add store'}
            description={
                store
                    ? undefined
                    : 'It starts empty, with one admin who can add the staff'
            }
            form={store ? update.form(store.id) : add.form()}
            // The form only notices typing. Undefined lets it decide.
            isDirty={dueOn !== firstDue || undefined}
            submitLabel={store ? 'Save changes' : 'Add store'}
        >
            {(errors) => (
                <>
                    <RadioCards
                        legend="What kind of store"
                        name="type"
                        defaultValue={store?.type ?? 'sari-sari'}
                        options={types}
                        hint={
                            store &&
                            'This only changes which pages they see. Nothing is deleted'
                        }
                        error={errors.type}
                    />
                    <Field
                        label="Store name"
                        name="name"
                        defaultValue={store?.name}
                        placeholder="Tindahan ni Aling Nena"
                        maxLength={255}
                        autoComplete="off"
                        required
                        error={errors.name}
                    />
                    <Field
                        label="Monthly fee"
                        name="monthly_fee"
                        type="number"
                        inputMode="decimal"
                        min={0.01}
                        step="0.01"
                        value={fee}
                        onChange={({ target }) => setFee(target.value)}
                        hint="In pesos. Leave it empty if the store is free"
                        error={errors.monthly_fee}
                    />
                    {fee !== '' && (
                        <div className="grid justify-items-start gap-2">
                            <span
                                aria-hidden="true"
                                className="text-sm font-medium"
                            >
                                Next payment due
                            </span>
                            <DatePicker
                                label="Next payment due"
                                value={dueOn}
                                today={today}
                                max={addMonths(today, 24)}
                                onChange={setDueOn}
                            />
                            <input type="hidden" name="due_on" value={dueOn} />
                            <InputError message={errors.due_on} />
                        </div>
                    )}
                    {!store && (
                        <>
                            <Field
                                label="Name of the admin"
                                name="admin_name"
                                maxLength={255}
                                autoComplete="off"
                                required
                                error={errors.admin_name}
                            />
                            <Field
                                label="Username"
                                name="username"
                                maxLength={50}
                                autoComplete="off"
                                autoCapitalize="none"
                                spellCheck={false}
                                required
                                hint="Letters, numbers, dashes and underscores. No two people can share one, even in different stores"
                                error={errors.username}
                            />
                            <Field
                                label="Password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required
                                hint={passwordHint}
                                error={errors.password}
                            />
                        </>
                    )}
                </>
            )}
        </FormDialog>
    );
}
