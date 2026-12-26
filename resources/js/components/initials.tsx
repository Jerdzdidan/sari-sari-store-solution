/** A person's initials, in place of a photo. */
export default function Initials({ name }: { name: string }) {
    const initials = name
        .split(/\s+/)
        .map((word) => word.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-medium text-primary"
        >
            {initials}
        </span>
    );
}
