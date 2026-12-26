import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** A search field with its icon. `className` is for the box around it. */
export default function SearchBox({
    className,
    ...props
}: ComponentProps<'input'>) {
    return (
        <div className={cn('relative', className)}>
            <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" className="pl-12" {...props} />
        </div>
    );
}
