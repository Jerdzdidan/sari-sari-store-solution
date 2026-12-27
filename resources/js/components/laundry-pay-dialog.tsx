import type { DialogState } from '@/components/form-dialog';
import FormDialog from '@/components/form-dialog';
import InputError from '@/components/input-error';
import PayFields from '@/components/pay-fields';
import { bagsText, unpaid } from '@/lib/laundry';
import { peso } from '@/lib/utils';
import { claim, pay } from '@/routes/laundry';
import type { LaundryOrder } from '@/types';

/** Takes a payment for an order, and hands the laundry over with `isClaim`. */
export default function LaundryPayDialog({
    order,
    isClaim = false,
    ...state
}: DialogState & { order: LaundryOrder; isClaim?: boolean }) {
    const left = unpaid(order);

    return (
        <FormDialog
            {...state}
            title={isClaim ? `Hand over no. ${order.number}` : 'Record payment'}
            description={
                isClaim
                    ? `${bagsText(order)} for ${order.customer.name}. The number on the stub and on ${order.bags === 1 ? 'the bag' : 'every bag'} has to be ${order.number}`
                    : `For no. ${order.number} of ${order.customer.name}`
            }
            form={isClaim ? claim.form(order.id) : pay.form(order.id)}
            submitLabel={isClaim ? 'Hand over' : 'Save payment'}
        >
            {(errors) => (
                <>
                    <p className="flex items-baseline justify-between gap-4 border-t pt-5">
                        <span className="text-lg font-medium">
                            {left > 0 ? 'Left to pay' : 'Paid in full'}
                        </span>
                        <span className="text-4xl leading-none font-medium tabular-nums">
                            {peso(left > 0 ? left : order.total)}
                        </span>
                    </p>
                    {left > 0 ? (
                        <PayFields
                            due={left}
                            later={isClaim ? 'Utang' : undefined}
                            errors={errors}
                        />
                    ) : (
                        <input type="hidden" name="utang" value="0" />
                    )}
                    <InputError message={errors.order ?? errors.utang} />
                </>
            )}
        </FormDialog>
    );
}
