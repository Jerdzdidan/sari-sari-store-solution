import type { InertiaLinkProps } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const barStyle = 'flex gap-1 rounded-lg bg-muted p-1';
const optionStyle =
    'flex flex-1 items-center justify-center rounded-md font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground';

/** Switches a page between views. Each option is a link. */
export function SwitchLinks({
    label,
    options,
    className,
}: {
    label: string;
    options: (InertiaLinkProps & { title: string; isCurrent: boolean })[];
    className?: string;
}) {
    return (
        <nav aria-label={label} className={cn(barStyle, className)}>
            {options.map(({ title, isCurrent, ...link }) => (
                <Link
                    key={title}
                    {...link}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={cn(
                        optionStyle,
                        'h-10 px-3 text-sm aria-[current]:bg-card aria-[current]:text-foreground aria-[current]:shadow-xs md:px-4',
                    )}
                >
                    {title}
                </Link>
            ))}
        </nav>
    );
}

/** One choice in a form. */
export function SwitchRadios<Value extends string>({
    legend,
    name,
    value,
    options,
    onChange,
    required,
    className,
}: {
    legend: string;
    name: string;
    /** Nothing is chosen yet when this is undefined. */
    value: Value | undefined;
    options: { title: string; value: Value; icon?: LucideIcon }[];
    onChange: (value: Value) => void;
    required?: boolean;
    className?: string;
}) {
    return (
        <fieldset className={cn(barStyle, className)}>
            <legend className="sr-only">{legend}</legend>
            {options.map(({ title, value: option, icon: Icon }) => (
                <label
                    key={option}
                    className={cn(
                        optionStyle,
                        'h-11 cursor-pointer gap-2 has-checked:bg-card has-checked:text-foreground has-checked:shadow-xs has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50',
                    )}
                >
                    <input
                        type="radio"
                        name={name}
                        value={option}
                        checked={value === option}
                        onChange={() => onChange(option)}
                        required={required}
                        className="sr-only"
                    />
                    {Icon && <Icon className="size-4" />}
                    {title}
                </label>
            ))}
        </fieldset>
    );
}
