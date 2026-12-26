import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/** Only Chromium browsers send this, so TypeScript does not know it. */
type InstallPromptEvent = Event & { prompt: () => Promise<unknown> };

let installPrompt: InstallPromptEvent | null = null;
// Kept outside the component, so only a refresh brings the button back.
let wasUsed = false;

// It comes once, often on the login page, so listen before the button exists.
window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
});

const isApple =
    /iPhone|iPad/.test(navigator.userAgent) ||
    // An iPad says it is a Mac, but no Mac has a touch screen.
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

// Chrome turns an http address into a plain shortcut, never an app.
const canInstall = isApple || window.isSecureContext;

const steps = isApple
    ? [
          'Tap the Share button of your browser, the square with an arrow',
          'Choose Add to Home Screen',
          'Tap Add',
      ]
    : [
          'Open the menu of your browser, the three dots',
          'Choose Add to Home screen or Install app',
          'Tap Install',
      ];

/** Shows on a phone or tablet, until it is used or the app runs from its own icon. */
export default function InstallButton({
    className,
    children,
}: {
    className?: string;
    children: ReactNode;
}) {
    const [isHidden, setIsHidden] = useState(wasUsed);
    const [showsSteps, setShowsSteps] = useState(false);

    useEffect(() => {
        window.addEventListener('appinstalled', hide);

        return () => window.removeEventListener('appinstalled', hide);
    }, []);

    function hide() {
        wasUsed = true;
        setIsHidden(true);
    }

    function install() {
        if (installPrompt) {
            // The browser asks to confirm, then installs the app by itself.
            void installPrompt.prompt();
            hide();
        } else {
            setShowsSteps(true);
        }
    }

    if (isHidden) {
        return null;
    }

    return (
        <>
            <button
                type="button"
                aria-label="Install app"
                onClick={install}
                className={cn(className, 'hidden installable:flex')}
            >
                {children}
            </button>
            <Dialog open={showsSteps} onOpenChange={hide}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Install app</DialogTitle>
                        <DialogDescription className="text-base">
                            {canInstall
                                ? 'It gets its own icon and opens without the browser bars'
                                : 'This address starts with http, so your browser can only add a shortcut. Open the app from an https address to install it'}
                        </DialogDescription>
                    </DialogHeader>
                    {canInstall && (
                        <ol className="grid gap-4">
                            {steps.map((step, index) => (
                                <li
                                    key={step}
                                    className="flex items-center gap-4"
                                >
                                    <span
                                        aria-hidden="true"
                                        className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 font-medium text-primary"
                                    >
                                        {index + 1}
                                    </span>
                                    {step}
                                </li>
                            ))}
                        </ol>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
