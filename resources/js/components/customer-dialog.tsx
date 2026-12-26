import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { store, update } from '@/routes/customers';
import type { Customer } from '@/types';

export default function CustomerDialog({
    customer,
    ...state
}: DialogState & { customer?: Customer }) {
    return (
        <FormDialog
            {...state}
            title={customer ? 'Edit customer' : 'Add customer'}
            form={customer ? update.form(customer.id) : store.form()}
            submitLabel={customer ? 'Save changes' : 'Add customer'}
        >
            {(errors) => (
                <>
                    <Field
                        label="Name"
                        name="name"
                        defaultValue={customer?.name}
                        placeholder="Aling Rosa"
                        maxLength={255}
                        autoComplete="off"
                        required
                        error={errors.name}
                    />
                    <Field
                        label="Utang from your notebook"
                        name="opening_balance"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        defaultValue={customer?.opening_balance}
                        placeholder="0.00"
                        hint="What they owed before you used this app"
                        error={errors.opening_balance}
                    />
                </>
            )}
        </FormDialog>
    );
}
