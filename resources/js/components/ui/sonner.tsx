import { useFlashToast } from '@/hooks/use-flash-toast';
import { Toaster as Sonner } from 'sonner';

function Toaster() {
    useFlashToast();

    return (
        <Sonner
            theme="light"
            position="top-center"
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    fontFamily: 'inherit',
                } as React.CSSProperties
            }
        />
    );
}

export { Toaster };
