import type { FormComponentProps, FormComponentRef } from '@inertiajs/core';
import { Form } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { newRequestCode } from '@/lib/request-code';

export type DialogState = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

type Props = DialogState & {
    title: string;
    description?: ReactNode;
    form: Pick<FormComponentProps, 'action' | 'method'>;
    options?: FormComponentProps['options'];
    submitLabel: string;
    canSubmit?: boolean;
    /** Says if there is typing to lose. The form decides when this is left out. */
    isDirty?: boolean;
    children: (errors: Record<string, string>) => ReactNode;
};

/** A form in a modal. It asks before it throws away what someone typed. */
export default function FormDialog({
    open,
    onOpenChange,
    title,
    description,
    form,
    options,
    submitLabel,
    canSubmit = true,
    isDirty,
    children,
}: Props) {
    const ref = useRef<FormComponentRef>(null);
    const [isLeaving, setIsLeaving] = useState(false);
    const [requestCode, setRequestCode] = useState(newRequestCode);

    function close() {
        setIsLeaving(false);
        setRequestCode(newRequestCode());
        onOpenChange(false);
    }

    function requestClose() {
        if (isDirty ?? ref.current?.isDirty) {
            setIsLeaving(true);
        } else {
            close();
        }
    }

    return (
        <Dialog open={open} onOpenChange={requestClose}>
            <DialogContent
                {...(!description && { 'aria-describedby': undefined })}
                onEscapeKeyDown={(event) => {
                    // An open calendar closes first, and the form stays.
                    const popover =
                        document.querySelector<HTMLElement>(':popover-open');

                    if (popover) {
                        event.preventDefault();
                        popover.hidePopover();
                    }
                }}
            >
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && (
                        <DialogDescription className="text-base">
                            {description}
                        </DialogDescription>
                    )}
                </DialogHeader>
                <Form
                    {...form}
                    ref={ref}
                    options={{ preserveScroll: true, ...options }}
                    onSuccess={close}
                    className="grid gap-6"
                >
                    {({ errors, processing }) => (
                        <>
                            <input
                                type="hidden"
                                name="request_code"
                                value={requestCode}
                            />
                            {children(errors)}
                            {isLeaving ? (
                                <DialogFooter
                                    role="alert"
                                    className="items-center rounded-lg bg-low p-4 text-low-foreground sm:justify-between"
                                >
                                    <p className="text-sm font-medium">
                                        Close without saving?
                                    </p>
                                    <div className="flex gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="text-foreground"
                                            onClick={close}
                                        >
                                            Discard
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            autoFocus
                                            onClick={() => setIsLeaving(false)}
                                        >
                                            Keep editing
                                        </Button>
                                    </div>
                                </DialogFooter>
                            ) : (
                                <DialogFooter>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={requestClose}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={processing || !canSubmit}
                                    >
                                        {processing && <Spinner />}
                                        {submitLabel}
                                    </Button>
                                </DialogFooter>
                            )}
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
