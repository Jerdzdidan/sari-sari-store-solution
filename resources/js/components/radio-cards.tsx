import InputError from '@/components/input-error';

/** One choice in a form, where each option needs a few words. */
export default function RadioCards({
    legend,
    name,
    defaultValue,
    options,
    hint,
    error,
}: {
    legend: string;
    name: string;
    defaultValue: string;
    options: { value: string; title: string; description: string }[];
    hint?: string;
    error?: string;
}) {
    return (
        <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="mb-2 text-sm leading-none font-medium">
                {legend}
            </legend>
            {options.map(({ value, title, description }) => (
                <label
                    key={value}
                    className="flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors hover:bg-muted has-checked:border-primary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                >
                    <input
                        type="radio"
                        name={name}
                        value={value}
                        defaultChecked={value === defaultValue}
                        className="size-5 shrink-0 accent-primary outline-none"
                    />
                    <span className="grid content-start gap-1 text-sm">
                        <span className="font-medium">{title}</span>
                        <span className="text-muted-foreground">
                            {description}
                        </span>
                    </span>
                </label>
            ))}
            {hint && (
                <p className="text-sm text-muted-foreground sm:col-span-2">
                    {hint}
                </p>
            )}
            <InputError message={error} />
        </fieldset>
    );
}
