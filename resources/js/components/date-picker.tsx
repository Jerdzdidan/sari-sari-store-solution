import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import {
    addDays,
    addMonths,
    daysInMonth,
    formatDay,
    weekday,
} from '@/lib/days';
import { cn } from '@/lib/utils';

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Picks a day from `min` up to `max`, which is today when left out. Days are text like "2026-12-26". */
export default function DatePicker({
    value,
    today,
    min = '',
    max = today,
    label = 'Show another day, now',
    onChange,
}: {
    value: string;
    today: string;
    min?: string;
    max?: string;
    /** Read out before the day. */
    label?: string;
    onChange: (day: string) => void;
}) {
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    const calendar = useRef<HTMLDivElement>(null);
    // The day the arrow keys are on. Its month is the one that shows.
    const [cursor, setCursor] = useState(value);
    const month = cursor.slice(0, 7);
    const first = `${month}-01`;
    const days = Array.from({ length: daysInMonth(first) }, (_, index) =>
        addDays(first, index),
    );
    const inRange = (day: string) => (day > max ? max : day < min ? min : day);

    function focusDay(day: string) {
        calendar.current
            ?.querySelector<HTMLElement>(`[data-day="${day}"]`)
            ?.focus();
    }

    function onKeyDown(event: KeyboardEvent) {
        const moves: Partial<Record<string, () => string>> = {
            ArrowLeft: () => addDays(cursor, -1),
            ArrowRight: () => addDays(cursor, 1),
            ArrowUp: () => addDays(cursor, -7),
            ArrowDown: () => addDays(cursor, 7),
            PageUp: () => addMonths(cursor, -1),
            PageDown: () => addMonths(cursor, 1),
        };
        const next = moves[event.key]?.();

        if (next) {
            event.preventDefault();
            // The new month has to be on the page before its day can get the focus.
            flushSync(() => setCursor(inRange(next)));
            focusDay(inRange(next));
        }
    }

    function pick(day: string) {
        calendar.current?.hidePopover();

        if (day !== value) {
            onChange(day);
        }
    }

    return (
        <>
            <Button
                ref={trigger}
                type="button"
                variant="outline"
                popoverTarget={id}
                className="h-10 px-4 text-base tabular-nums"
            >
                <CalendarDays className="text-primary" />
                <span className="sr-only">{label} </span>
                {value === today
                    ? 'Today'
                    : formatDay(value, {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                      })}
            </Button>

            {/* The browser closes it on Escape and on a tap outside. */}
            <div
                ref={calendar}
                id={id}
                popover="auto"
                role="group"
                aria-label="Choose a day"
                onBeforeToggle={({ newState, currentTarget }) => {
                    if (newState === 'open' && trigger.current) {
                        const box = trigger.current.getBoundingClientRect();
                        const left = Math.min(
                            box.left,
                            document.documentElement.clientWidth - 340,
                        );
                        // The calendar is at most 440px high, and has to fit above the bottom of a phone.
                        const top = Math.min(
                            box.bottom + 8,
                            window.innerHeight - 440,
                        );
                        currentTarget.style.top = `${Math.max(12, top) + window.scrollY}px`;
                        currentTarget.style.left = `${Math.max(12, left)}px`;
                        setCursor(inRange(value));
                    }
                }}
                onToggle={({ newState }) => {
                    if (newState === 'open') {
                        focusDay(cursor);
                    }
                }}
                className="absolute inset-auto m-0 w-82 max-w-[calc(100vw-1.5rem)] rounded-2xl border bg-popover p-4 text-popover-foreground shadow-lg transition-opacity duration-150 starting:opacity-0"
            >
                <div className="mb-3 flex items-center justify-between">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="The month before"
                        disabled={month <= min.slice(0, 7)}
                        onClick={() =>
                            setCursor(inRange(addMonths(cursor, -1)))
                        }
                    >
                        <ChevronLeft />
                    </Button>
                    <p aria-live="polite" className="text-base font-medium">
                        {formatDay(first, { month: 'long', year: 'numeric' })}
                    </p>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="The next month"
                        disabled={month >= max.slice(0, 7)}
                        onClick={() => setCursor(inRange(addMonths(cursor, 1)))}
                    >
                        <ChevronRight />
                    </Button>
                </div>

                <div className="grid grid-cols-7 gap-y-1" onKeyDown={onKeyDown}>
                    {weekdays.map((name) => (
                        <span
                            key={name}
                            aria-hidden="true"
                            className="pb-1 text-center text-sm text-muted-foreground"
                        >
                            {name}
                        </span>
                    ))}
                    {days.map((day, index) => (
                        <button
                            key={day}
                            type="button"
                            data-day={day}
                            aria-label={formatDay(day, { dateStyle: 'full' })}
                            aria-pressed={day === value}
                            aria-current={day === today ? 'date' : undefined}
                            disabled={day > max || day < min}
                            tabIndex={day === cursor ? 0 : -1}
                            onClick={() => pick(day)}
                            style={
                                index === 0
                                    ? { gridColumnStart: weekday(day) + 1 }
                                    : undefined
                            }
                            className={cn(
                                'grid h-10 place-items-center rounded-md text-base tabular-nums transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:text-muted-foreground/50',
                                day === today &&
                                    'font-medium text-primary ring-1 ring-primary/40 ring-inset',
                                day === value &&
                                    'bg-primary font-medium text-primary-foreground hover:bg-primary/90',
                            )}
                        >
                            {index + 1}
                        </button>
                    ))}
                </div>

                {value !== today && (
                    <Button
                        type="button"
                        variant="outline"
                        className="mt-4 w-full"
                        onClick={() => pick(today)}
                    >
                        Go to today
                    </Button>
                )}
            </div>
        </>
    );
}
