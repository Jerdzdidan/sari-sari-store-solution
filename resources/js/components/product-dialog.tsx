import { useState } from 'react';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { cn, peso } from '@/lib/utils';
import { store, update } from '@/routes/products';
import type { Product, ReloadOptions } from '@/types';

type Props = DialogState & { product?: Product; reload?: ReloadOptions };

export default function ProductDialog({ product, reload, ...state }: Props) {
    return (
        <FormDialog
            {...state}
            title={product ? 'Edit product' : 'Add product'}
            description={
                product
                    ? 'The stock stays the same. Change it with stock in, stock out or a count'
                    : 'You can change everything here later'
            }
            form={product ? update.form(product.id) : store.form()}
            options={reload}
            submitLabel={product ? 'Save changes' : 'Add product'}
        >
            {(errors) => <ProductFields product={product} errors={errors} />}
        </FormDialog>
    );
}

function ProductFields({
    product,
    errors,
}: {
    product?: Product;
    errors: Record<string, string>;
}) {
    const [cost, setCost] = useState(product?.cost ?? '');
    const [price, setPrice] = useState(product?.price ?? '');
    const profit = Number(price) - Number(cost);

    return (
        <>
            <Field
                label="Name"
                name="name"
                defaultValue={product?.name}
                placeholder="Lucky Me Pancit Canton 60g"
                maxLength={255}
                required
                error={errors.name}
            />
            <Field
                label="SKU or barcode"
                name="sku"
                defaultValue={product?.sku ?? ''}
                placeholder="Optional"
                maxLength={50}
                autoComplete="off"
                error={errors.sku}
            />
            <div className="grid gap-3">
                <div className="grid grid-cols-2 gap-4">
                    <Field
                        label="Cost"
                        name="cost"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        value={cost}
                        onChange={(event) => setCost(event.target.value)}
                        required
                        hint="What you pay for one"
                        error={errors.cost}
                    />
                    <Field
                        label="Price"
                        name="price"
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        value={price}
                        onChange={(event) => setPrice(event.target.value)}
                        required
                        hint="What a customer pays"
                        error={errors.price}
                    />
                </div>
                {cost && price && (
                    <p
                        aria-live="polite"
                        className={cn(
                            'rounded-md bg-muted px-4 py-3 text-sm',
                            profit < 0 && 'bg-out text-out-foreground',
                        )}
                    >
                        {profit < 0
                            ? `You lose ${peso(-profit)} on each one`
                            : `You earn ${peso(profit)} on each one`}
                    </p>
                )}
            </div>
            <div className="grid grid-cols-2 gap-4">
                <Field
                    label="Reorder level"
                    name="reorder_level"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    defaultValue={product?.reorder_level}
                    required
                    hint="Shows Paubos na at this count"
                    error={errors.reorder_level}
                />
                {!product && (
                    <Field
                        label="Stock now"
                        name="opening_stock"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        placeholder="0"
                        hint="Count on the shelf"
                        error={errors.opening_stock}
                    />
                )}
            </div>
        </>
    );
}
