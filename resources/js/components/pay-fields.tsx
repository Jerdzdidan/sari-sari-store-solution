import { useState } from 'react';
import Field from '@/components/field';
import InputError from '@/components/input-error';
import { SwitchRadios } from '@/components/switch';
import { peso } from '@/lib/utils';
import type { PaidWith } from '@/types';

/** How someone pays for laundry, and how much. Staff have to choose, so a wrong guess is never saved. */
export default function PayFields({
    due,
    later,
    errors,
}: {
    /** What is left to pay, in pesos. */
    due: number;
    /** The choice to pay nothing now, when there is one. */
    later?: 'Pays later' | 'Utang';
    errors: Record<string, string>;
}) {
    const [how, setHow] = useState<PaidWith | ''>();
    // Follows what is due until someone types an amount.
    const [typed, setTyped] = useState<string>();
    const amount = how ? (typed ?? due.toFixed(2)) : '0';
    const left = Math.max(0, Math.round((due - Number(amount)) * 100)) / 100;

    return (
        <>
            <SwitchRadios
                legend="How they pay"
                name="paid_with"
                value={how}
                options={[
                    ...(later ? [{ title: later, value: '' as const }] : []),
                    { title: 'Cash', value: 'cash' },
                    { title: 'GCash', value: 'gcash' },
                ]}
                onChange={setHow}
                required
            />
            {how ? (
                <Field
                    label={how === 'cash' ? 'Cash received' : 'GCash received'}
                    name="amount"
                    type="number"
                    inputMode="decimal"
                    min={0.01}
                    max={due}
                    step="0.01"
                    value={amount}
                    onChange={({ target }) => setTyped(target.value)}
                    required
                    hint={
                        left > 0
                            ? `${peso(left)} ${later === 'Utang' ? 'becomes utang' : 'is left to pay'}`
                            : undefined
                    }
                    error={errors.amount}
                />
            ) : (
                <InputError message={errors.amount} />
            )}
            {later === 'Utang' && (
                <input type="hidden" name="utang" value={left} />
            )}
        </>
    );
}
