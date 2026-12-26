import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import Field from '@/components/field';
import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import { Button } from '@/components/ui/button';
import { movementTypes } from '@/lib/movement-types';
import { cn } from '@/lib/utils';
import { store } from '@/routes/products/movements';
import type { MovementType, Product, ReloadOptions } from '@/types';

type Props = DialogState & {
    product: Pick<Product, 'id' | 'name' | 'stock'>;
    startWith: MovementType;
    reload?: ReloadOptions;
};

// A count starts blank. A 1 left in the box would set the stock to 1.
const firstQuantity = (type: MovementType) => (type === 'adjust' ? '' : '1');

/** Render this only while it is open, so it never keeps the last numbers. */
export default function StockDialog({
    product,
    startWith,
    reload,
    ...state
}: Props) {
    const [type, setType] = useState(startWith);
    const [quantity, setQuantity] = useState(firstQuantity(startWith));
    const [reason, setReason] = useState('');
    const { label, question, reasons } = movementTypes[type];
    const amount = Number(quantity);
    const after = {
        in: product.stock + amount,
        out: product.stock - amount,
        adjust: amount,
    }[type];

    function changeType(next: MovementType) {
        setType(next);
        setQuantity(firstQuantity(next));
        setReason('');
    }

    function step(by: number) {
        setQuantity(
            String(
                Math.max(type === 'adjust' ? 0 : 1, Math.trunc(amount) + by),
            ),
        );
    }

    return (
        <FormDialog
            {...state}
            title={product.name}
            description={`${product.stock} in stock now`}
            form={store.form(product.id)}
            options={reload}
            submitLabel={`Save ${label.toLowerCase()}`}
            canSubmit={after >= 0}
            isDirty={quantity !== firstQuantity(type) || reason !== ''}
        >
            {(errors) => (
                <>
                    <fieldset className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                        <legend className="sr-only">What changed</legend>
                        {(['in', 'out', 'adjust'] as const).map((value) => {
                            const { label, icon: Icon } = movementTypes[value];

                            return (
                                <label
                                    key={value}
                                    className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                                >
                                    <input
                                        type="radio"
                                        name="type"
                                        value={value}
                                        checked={type === value}
                                        onChange={() => changeType(value)}
                                        className="sr-only"
                                    />
                                    <Icon className="size-4" />
                                    {label}
                                </label>
                            );
                        })}
                    </fieldset>

                    <div className="grid grid-cols-[auto_1fr_auto] gap-3">
                        <StepButton
                            label="One less"
                            onClick={() => step(-1)}
                            icon={Minus}
                        />
                        <Field
                            label={question}
                            name="quantity"
                            type="number"
                            inputMode="numeric"
                            min={type === 'adjust' ? 0 : 1}
                            max={100000}
                            step={1}
                            required
                            autoFocus
                            value={quantity}
                            onChange={(event) =>
                                setQuantity(event.target.value)
                            }
                            onFocus={(event) => event.target.select()}
                            error={errors.quantity ?? errors.type}
                            // The buttons beside it do what the small arrows would.
                            className="h-16 [appearance:textfield] text-center text-3xl font-medium [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <StepButton
                            label="One more"
                            onClick={() => step(1)}
                            icon={Plus}
                        />
                    </div>

                    <p
                        aria-live="polite"
                        className={cn(
                            'flex items-center justify-between rounded-md bg-muted px-4 py-3 text-sm tabular-nums',
                            after < 0 && 'bg-out text-out-foreground',
                        )}
                    >
                        {after < 0 ? (
                            `Only ${product.stock} in stock`
                        ) : (
                            <>
                                After saving
                                <span className="text-base font-medium">
                                    {quantity ? `${after} in stock` : ''}
                                </span>
                            </>
                        )}
                    </p>

                    <div className="grid gap-3">
                        <Field
                            label="Reason"
                            name="reason"
                            placeholder="Optional"
                            maxLength={255}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            error={errors.reason}
                        />
                        <div className="flex flex-wrap gap-2">
                            {reasons.map((suggestion) => (
                                <Button
                                    key={suggestion}
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    aria-pressed={reason === suggestion}
                                    onClick={() => setReason(suggestion)}
                                >
                                    {suggestion}
                                </Button>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </FormDialog>
    );
}

function StepButton({
    label,
    icon: Icon,
    onClick,
}: {
    label: string;
    icon: typeof Plus;
    onClick: () => void;
}) {
    return (
        <Button
            type="button"
            variant="outline"
            aria-label={label}
            onClick={onClick}
            // Below the label of the field between the two buttons.
            className="mt-[22px] h-16 w-14"
        >
            <Icon className="size-5" />
        </Button>
    );
}
