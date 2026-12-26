import { useState } from 'react';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { addMonths } from '@/lib/days';
import { dueDate, longDay } from '@/lib/last-active';
import { store as record } from '@/routes/stores/payments';
import type { Store } from '@/types';

/** Only for a store with a monthly fee. */
export default function StorePaymentDialog({
    store,
    ...state
}: DialogState & { store: Store }) {
    const [months, setMonths] = useState('1');
    const [amount, setAmount] = useState(store.monthly_fee ?? '');
    const count = Number(months);
    const isValid = Number.isInteger(count) && count >= 1 && count <= 12;

    return (
        <FormDialog
            {...state}
            title="Record payment"
            description={dueDate(store)}
            form={record.form(store.id)}
            submitLabel="Save payment"
        >
            {(errors) => (
                <>
                    <Field
                        label="Months paid"
                        name="months"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={12}
                        value={months}
                        onChange={({ target }) => {
                            setMonths(target.value);
                            setAmount(
                                (
                                    Number(target.value) *
                                    Number(store.monthly_fee)
                                ).toFixed(2),
                            );
                        }}
                        required
                        hint={
                            isValid && store.due_on
                                ? `Next payment due ${longDay(addMonths(store.due_on, count))}`
                                : 'From 1 to 12'
                        }
                        error={errors.months}
                    />
                    <Field
                        label="Amount received"
                        name="amount"
                        type="number"
                        inputMode="decimal"
                        min={0.01}
                        step="0.01"
                        value={amount}
                        onChange={({ target }) => setAmount(target.value)}
                        required
                        hint="Change it if you gave a discount"
                        error={errors.amount}
                    />
                </>
            )}
        </FormDialog>
    );
}
