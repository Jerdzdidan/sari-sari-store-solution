import { useState } from 'react';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import InputError from '@/components/input-error';
import { SwitchRadios } from '@/components/switch';
import { store, update } from '@/routes/laundry/prices';
import type { LaundryPrice, LaundryUnit } from '@/types';

/** Render this only while it is open, so it starts from the saved unit every time. */
export default function LaundryPriceDialog({
    price,
    ...state
}: DialogState & { price?: LaundryPrice }) {
    const [unit, setUnit] = useState<LaundryUnit>(price?.unit ?? 'kilo');

    return (
        <FormDialog
            {...state}
            title={price ? 'Edit price' : 'Add price'}
            description={
                price
                    ? 'Orders you already took in keep their price'
                    : undefined
            }
            form={price ? update.form(price.id) : store.form()}
            submitLabel={price ? 'Save changes' : 'Add price'}
        >
            {(errors) => (
                <>
                    <Field
                        label="Name"
                        name="name"
                        defaultValue={price?.name}
                        placeholder="Wash dry fold"
                        maxLength={255}
                        autoComplete="off"
                        required
                        error={errors.name}
                    />
                    <div className="grid gap-2">
                        <span
                            aria-hidden="true"
                            className="text-sm font-medium"
                        >
                            Charged per
                        </span>
                        <SwitchRadios
                            legend="Charged per"
                            name="unit"
                            value={unit}
                            options={[
                                { title: 'Kilo', value: 'kilo' },
                                { title: 'Load', value: 'load' },
                                { title: 'Piece', value: 'piece' },
                            ]}
                            onChange={setUnit}
                        />
                        <InputError message={errors.unit} />
                    </div>
                    <Field
                        label={`Price per ${unit}`}
                        name="price"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        defaultValue={price?.price}
                        placeholder="0.00"
                        required
                        error={errors.price}
                    />
                    {unit === 'kilo' && (
                        <Field
                            label="Minimum kilos"
                            name="minimum"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            defaultValue={Number(price?.minimum) || ''}
                            hint="They pay for this much when they bring less. Leave it empty if you have none"
                            error={errors.minimum}
                        />
                    )}
                </>
            )}
        </FormDialog>
    );
}
