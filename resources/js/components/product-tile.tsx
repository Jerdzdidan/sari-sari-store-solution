import { cn } from '@/lib/utils';

// Sachet colors, each with an ink that reads on it.
const wrappers = [
    ['#17805f', '#ffffff'],
    ['#f6b73c', '#4a2d00'],
    ['#c23b2e', '#ffffff'],
    ['#2468a8', '#ffffff'],
    ['#e9743a', '#3d1700'],
    ['#8fc7b4', '#0b3c30'],
];

/** A sachet with the product's first letter. The same name always gets the same color. */
export default function ProductTile({
    name,
    small = false,
}: {
    name: string;
    small?: boolean;
}) {
    const sum = Array.from(name).reduce(
        (total, letter) => total + letter.charCodeAt(0),
        0,
    );
    const [wrapper, ink] = wrappers[sum % wrappers.length];

    return (
        <svg
            viewBox="0 0 40 48"
            aria-hidden="true"
            className={cn('shrink-0', small ? 'h-9' : 'h-12')}
        >
            <path
                d="M2 3l3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3 3 3v42l-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3-3-3z"
                fill={wrapper}
            />
            <path d="M2 8h36M2 40h36" stroke={ink} strokeOpacity=".35" />
            <text
                x="20"
                y="31"
                textAnchor="middle"
                fill={ink}
                className="font-sign text-xl"
            >
                {name.charAt(0).toUpperCase()}
            </text>
        </svg>
    );
}
