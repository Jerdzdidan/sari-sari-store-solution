import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { peso } from '@/lib/utils';
import { store } from '@/routes/customers/payments';
import type { Customer } from '@/types';

export default function PaymentDialog({
    customer,
    ...state
}: DialogState & { customer: Customer }) {
    return (
        <FormDialog
            {...state}
            title="Record payment"
            description={`${customer.name} owes ${peso(customer.balance)}`}
            form={store.form(customer.id)}
            submitLabel="Save payment"
        >
            {(errors) => (
                <Field
                    label="Cash received"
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
            )}
        </FormDialog>
    );
}
