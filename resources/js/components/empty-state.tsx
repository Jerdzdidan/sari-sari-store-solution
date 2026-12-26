import type { ReactNode } from 'react';

/** An empty shelf, what belongs on it, and a way to fill it. */
export default function EmptyState({
    title,
    children,
}: {
    title: string;
    children?: ReactNode;
}) {
    return (
        <div className="grid justify-items-center gap-4 px-6 py-14 text-center">
            <svg viewBox="0 0 120 64" aria-hidden="true" className="h-16">
                <path d="M12 0h4v64h-4zM104 0h4v64h-4z" fill="#c9a26b" />
                <path d="M4 26h112v5H4zM4 57h112v5H4z" fill="#b98c50" />
                <path
                    d="M34 14l2-2 2 2 2-2 2 2 2-2 2 2v11H34z"
                    className="fill-mango"
                />
                <path
                    d="M72 42h12v15H72zM74 38h8v4h-8z"
                    className="fill-primary/25"
                />
            </svg>
            <p className="max-w-sm text-muted-foreground">{title}</p>
            {children}
        </div>
    );
}
