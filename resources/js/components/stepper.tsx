import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** A count, with a button for one less and one for one more. */
export default function Stepper({
    label,
    value,
    min = 0,
    max = Infinity,
    onChange,
}: {
    /** What it counts, read out by the buttons. */
    label: string;
    value: number;
    min?: number;
    max?: number;
    onChange: (value: number) => void;
}) {
    return (
        <div className="flex shrink-0 items-center gap-3">
            <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`One less ${label}`}
                disabled={value <= min}
                onClick={() => onChange(value - 1)}
            >
                <Minus />
            </Button>
            <span className="w-6 text-center text-lg font-medium tabular-nums">
                {value}
            </span>
            <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`One more ${label}`}
                disabled={value >= max}
                onClick={() => onChange(value + 1)}
            >
                <Plus />
            </Button>
        </div>
    );
}
