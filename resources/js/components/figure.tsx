import type { InertiaLinkProps } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** One number that matters, with what it is and what it means. */
export default function Figure({
    label,
    value,
    note,
    href,
    className,
}: {
    label: string;
    value: ReactNode;
    note: string;
    href?: InertiaLinkProps['href'];
    className?: string;
}) {
    const style = cn(
        '@container grid content-start gap-3 rounded-2xl border bg-card p-5 transition-colors md:p-6',
        href && 'hover:bg-muted',
        className,
    );
    const content = (
        <>
            <span className="text-base font-medium">{label}</span>
            {/* Shrinks with the card, so an amount never breaks in the middle. */}
            <span className="text-[clamp(1.25rem,17cqi,2.25rem)] leading-none font-medium whitespace-nowrap tabular-nums">
                {value}
            </span>
            <span className="text-sm opacity-90">{note}</span>
        </>
    );

    return href ? (
        <Link href={href} className={style}>
            {content}
        </Link>
    ) : (
        <div className={style}>{content}</div>
    );
}
