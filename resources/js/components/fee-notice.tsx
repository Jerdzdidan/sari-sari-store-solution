import { longDay } from '@/lib/last-active';
import { cn, peso } from '@/lib/utils';

/** Only sent to the admin, when the monthly fee is due soon or late. */
export type Fee = { amount: string; due_on: string; is_late: boolean } | null;

export default function FeeNotice({ fee }: { fee: Fee }) {
    return (
        fee && (
            <section
                className={cn(
                    'mb-6 grid gap-1 rounded-2xl p-5 md:p-6',
                    fee.is_late
                        ? 'bg-out text-out-foreground'
                        : 'border bg-card',
                )}
            >
                <h2 className="text-lg font-medium">
                    Your monthly fee {fee.is_late ? 'was' : 'is'} due{' '}
                    {longDay(fee.due_on)}
                </h2>
                <p>
                    It is {peso(fee.amount)} a month.{' '}
                    {fee.is_late
                        ? 'Please pay the person who set up this app, or your store may be paused. Your records are kept either way.'
                        : 'You pay it to the person who set up this app.'}
                </p>
            </section>
        )
    );
}
