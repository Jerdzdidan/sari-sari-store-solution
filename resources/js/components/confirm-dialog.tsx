import type { InertiaLinkProps } from '@inertiajs/react';
import { Link } from '@inertiajs/react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

/** Asks before something that can not be taken back, or that stops other people. Render this only while it is open. */
export default function ConfirmDialog({
    title,
    description,
    label,
    action,
    onClose,
}: {
    title: string;
    description: string;
    label: string;
    action: InertiaLinkProps['href'];
    onClose: () => void;
}) {
    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="text-base">
                        {description}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Go back</Button>
                    </DialogClose>
                    <Button variant="destructive" asChild>
                        <Link
                            href={action}
                            as="button"
                            preserveScroll
                            onSuccess={onClose}
                            onError={(errors) => {
                                toast.error(Object.values(errors)[0]);
                            }}
                        >
                            {label}
                        </Link>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
