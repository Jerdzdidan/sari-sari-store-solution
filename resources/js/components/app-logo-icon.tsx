import type { SVGAttributes } from 'react';

/** A store stall under its awning. The same drawing as public/favicon.svg. */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="#0f5c4a" />
            <path d="M8 16h2v6h12v-6h2v9H8z" fill="#fff6e0" />
            <path
                d="M6 7h4v8a2 2 0 0 1-4 0zM14 7h4v8a2 2 0 0 1-4 0zM22 7h4v8a2 2 0 0 1-4 0z"
                fill="#f6b73c"
            />
            <path
                d="M10 7h4v8a2 2 0 0 1-4 0zM18 7h4v8a2 2 0 0 1-4 0z"
                fill="#fff6e0"
            />
        </svg>
    );
}
