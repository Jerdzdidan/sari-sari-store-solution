import { useState } from 'react';
import { cn } from '@/lib/utils';

export type FlowDay = { date: string; in: number; out: number };

const longDay = new Intl.DateTimeFormat('en-PH', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
});
const weekday = new Intl.DateTimeFormat('en-PH', { weekday: 'short' });
const shortDay = new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
});

/** A round distance between grid lines: 1, 2 or 5 times a power of ten. */
function gridStep(total: number) {
    const rough = Math.max(total / 5, 1);
    const power = 10 ** Math.floor(Math.log10(rough));

    return [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? rough;
}

/** Pieces that went out, above the line, and came in, below it, for each day. */
export default function FlowChart({ flow }: { flow: FlowDay[] }) {
    const [active, setActive] = useState<number | null>(null);
    // A date without a time is read as UTC, so give it one.
    const days = flow.map((day) => ({
        ...day,
        at: new Date(`${day.date}T00:00`),
    }));
    const highestOut = Math.max(...flow.map((day) => day.out));
    const highestIn = Math.max(...flow.map((day) => day.in));
    const step = gridStep(highestOut + highestIn);
    const top = Math.max(1, Math.ceil(highestOut / step)) * step;
    const bottom = Math.ceil(highestIn / step) * step;
    const position = (value: number) =>
        `${((top - value) / (top + bottom)) * 100}%`;
    const height = (value: number) => `${(value / (top + bottom)) * 100}%`;
    const lines = Array.from(
        { length: (top + bottom) / step + 1 },
        (_, index) => top - index * step,
    );
    const isMonth = flow.length > 7;
    const shown = active === null ? null : days[active];

    return (
        <figure>
            <figcaption className="sr-only">
                Pieces that went out and came in each day
            </figcaption>
            <div
                aria-hidden="true"
                className="relative h-72 lg:h-80"
                onPointerLeave={() => setActive(null)}
            >
                {lines.map((value) => (
                    <div
                        key={value}
                        className="absolute inset-x-0 flex -translate-y-1/2 items-center"
                        style={{ top: position(value) }}
                    >
                        <span className="w-10 pr-3 text-right text-xs text-muted-foreground tabular-nums">
                            {Math.abs(value)}
                        </span>
                        <span
                            className={cn(
                                'h-px flex-1 bg-border',
                                value === 0 && 'bg-input',
                            )}
                        />
                    </div>
                ))}
                <div className="absolute inset-y-0 right-0 left-10 flex">
                    {days.map((day, index) => (
                        <div
                            key={day.date}
                            onPointerEnter={() => setActive(index)}
                            className={cn(
                                'relative flex-1 rounded-sm transition-colors',
                                active === index && 'bg-foreground/5',
                            )}
                        >
                            <span
                                className="absolute inset-x-[18%] mx-auto max-w-10 rounded-t-sm bg-flow-out"
                                style={{
                                    top: position(day.out),
                                    height: height(day.out),
                                }}
                            />
                            <span
                                className="absolute inset-x-[18%] mx-auto mt-0.5 max-w-10 rounded-b-sm bg-flow-in"
                                style={{
                                    top: position(0),
                                    height: height(day.in),
                                }}
                            />
                        </div>
                    ))}
                </div>
                {shown && active !== null && (
                    <div
                        className="pointer-events-none absolute top-0 z-10 rounded-lg border bg-popover px-4 py-3 text-sm whitespace-nowrap shadow-lg"
                        style={{
                            left: `calc(2.5rem + (100% - 2.5rem) * ${(active + 0.5) / days.length})`,
                            // Stays inside the chart at both ends.
                            transform: `translateX(-${(active / (days.length - 1)) * 100}%)`,
                        }}
                    >
                        <p className="mb-2 font-medium">
                            {longDay.format(shown.at)}
                        </p>
                        <p className="flex items-center gap-2">
                            <Swatch className="bg-flow-out" />
                            Went out
                            <span className="ml-auto pl-6 font-medium tabular-nums">
                                {shown.out}
                            </span>
                        </p>
                        <p className="flex items-center gap-2">
                            <Swatch className="bg-flow-in" />
                            Came in
                            <span className="ml-auto pl-6 font-medium tabular-nums">
                                {shown.in}
                            </span>
                        </p>
                    </div>
                )}
            </div>
            <div
                aria-hidden="true"
                className="mt-3 ml-10 flex text-xs text-muted-foreground"
            >
                {days.map((day, index) => (
                    <span key={day.date} className="relative h-4 flex-1">
                        {(!isMonth || (days.length - 1 - index) % 7 === 0) && (
                            <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                                {(isMonth ? shortDay : weekday).format(day.at)}
                            </span>
                        )}
                    </span>
                ))}
            </div>
            {/* A table ignores the width that hides it, so a box does the hiding. */}
            <div className="sr-only">
                <table>
                    <thead>
                        <tr>
                            <th>Day</th>
                            <th>Went out</th>
                            <th>Came in</th>
                        </tr>
                    </thead>
                    <tbody>
                        {days.map((day) => (
                            <tr key={day.date}>
                                <td>{longDay.format(day.at)}</td>
                                <td>{day.out}</td>
                                <td>{day.in}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </figure>
    );
}

export function Swatch({ className }: { className: string }) {
    return <span className={cn('size-3 rounded-xs', className)} />;
}
