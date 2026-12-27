import { cn } from '@/lib/utils';

/** The claim number on a paper tag, the way it hangs on the bag. */
export default function ClaimTag({
    number,
    className,
}: {
    number: number;
    className?: string;
}) {
    return (
        <svg
            viewBox="0 0 64 40"
            role="img"
            aria-label={`Claim number ${number}`}
            className={cn('h-10 shrink-0', className)}
        >
            <path
                d="M13 1h45a5 5 0 0 1 5 5v28a5 5 0 0 1-5 5H13a5 5 0 0 1-3.6-1.5l-7-8A5 5 0 0 1 1 26V14a5 5 0 0 1 1.4-3.5l7-8A5 5 0 0 1 13 1z"
                className="fill-primary"
            />
            <circle cx="11" cy="20" r="3" className="fill-card" />
            <text
                x="38"
                y="20"
                textAnchor="middle"
                dominantBaseline="central"
                // A long number gets smaller letters, so it stays on the tag.
                fontSize={Math.min(22, 66 / String(number).length)}
                className="fill-primary-foreground font-sign"
            >
                {number}
            </text>
        </svg>
    );
}
