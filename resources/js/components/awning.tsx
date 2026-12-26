import { useId } from 'react';

/** The striped awning over the store. Set the height with a class. */
export default function Awning({ className }: { className?: string }) {
    const id = useId();

    return (
        <svg className={className} width="100%" aria-hidden="true">
            <pattern
                id={id}
                width="32"
                height="40"
                patternUnits="userSpaceOnUse"
            >
                <path d="M0 0h16v12a8 8 0 0 1-16 0z" className="fill-primary" />
                <path d="M16 0h16v12a8 8 0 0 1-16 0z" className="fill-mango" />
            </pattern>
            <rect width="100%" height="20" fill={`url(#${id})`} />
        </svg>
    );
}
