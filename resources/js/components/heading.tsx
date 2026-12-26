import type { InertiaLinkProps } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = {
    title: string;
    description?: ReactNode;
    back?: { title: string; href: NonNullable<InertiaLinkProps['href']> };
    children?: ReactNode;
};

export default function Heading({ title, description, back, children }: Props) {
    const actions = children && (
        <div className="flex shrink-0 gap-2">{children}</div>
    );

    return (
        <header className="mb-8">
            {back && (
                <div className="-mt-2 mb-2 flex min-h-11 items-center justify-between gap-4">
                    <Link
                        href={back.href}
                        className="flex min-w-0 items-center gap-2 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <ArrowLeft className="size-4 shrink-0" />
                        <span className="truncate">{back.title}</span>
                    </Link>
                    {actions}
                </div>
            )}
            <div className="flex items-start justify-between gap-4">
                <div className="grid min-w-0 gap-2">
                    <h1 className="text-3xl leading-tight font-medium md:text-4xl">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-base text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                {!back && actions}
            </div>
        </header>
    );
}
