import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { SwitchRadios } from '@/components/switch';
import { peso } from '@/lib/utils';
import { store } from '@/routes/customers/payments';
import type { Customer, PaidWith } from '@/types';

export default function PaymentDialog({
    customer,
    ...state
}: DialogState & { customer: Customer }) {
    const isLaundry = usePage().props.auth.user.store?.type === 'laundry';
    const [paidWith, setPaidWith] = useState<PaidWith>();

    return (
        <FormDialog
            {...state}
            title="Record payment"
            description={`${customer.name} owes ${peso(customer.balance)}`}
            form={store.form(customer.id)}
            submitLabel="Save payment"
        >
            {(errors) => (
                <>
                    {isLaundry && (
                        <SwitchRadios
                            legend="How they pay"
                            name="paid_with"
                            value={paidWith}
                            options={[
                                { title: 'Cash', value: 'cash' },
                                { title: 'GCash', value: 'gcash' },
                            ]}
                            onChange={setPaidWith}
                            required
                        />
                    )}
                    <Field
                        label={
                            paidWith === 'gcash'
                                ? 'GCash received'
                                : 'Cash received'
                        }
                        name="amount"
                        type="number"
                        inputMode="decimal"
                        min={0.01}
                        max={customer.balance}
                        step="0.01"
                        autoFocus
                        required
                        error={errors.amount}
                    />
                </>
            )}
        </FormDialog>
    );
}
