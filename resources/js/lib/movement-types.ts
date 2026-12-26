import { Equal, Minus, Plus } from 'lucide-react';

export const movementTypes = {
    in: {
        label: 'Stock in',
        icon: Plus,
        question: 'How many came in?',
        reasons: ['Delivery', 'Returned'],
    },
    out: {
        label: 'Stock out',
        icon: Minus,
        question: 'How many went out?',
        // Not "Sold". That goes through Benta, which also saves the money.
        reasons: ['Damaged', 'Expired', 'Home use'],
    },
    adjust: {
        label: 'Count',
        icon: Equal,
        question: 'How many are on the shelf?',
        reasons: ['Shelf count'],
    },
};
