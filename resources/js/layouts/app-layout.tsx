import { Link, router, usePage } from '@inertiajs/react';
import {
    ChevronsUpDown,
    CircleUser,
    Download,
    KeyRound,
    LogOut,
    Menu,
    PanelLeftClose,
    PanelLeftOpen,
    Plus,
    Search,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import Awning from '@/components/awning';
import CommandPalette from '@/components/command-palette';
import Initials from '@/components/initials';
import InstallButton from '@/components/install-button';
import PasswordDialog from '@/components/password-dialog';
import ProductDialog from '@/components/product-dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNavigation } from '@/hooks/use-navigation';
import { cn } from '@/lib/utils';
import { account, logout } from '@/routes';
import { create } from '@/routes/sales';

type OpenDialog = 'search' | 'product' | 'password' | null;

export default function AppLayout({ children }: { children: ReactNode }) {
    const { props, url } = usePage();
    const { user } = props.auth;
    const isAdmin = user.role === 'admin';
    const [isOpen, setIsOpen] = useState(props.sidebarOpen);
    const [dialog, setDialog] = useState<OpenDialog>(null);

    const { items, current } = useNavigation();

    useEffect(() => {
        // The server reads this, so the next page starts with the right width.
        document.cookie = `sidebar=${isOpen ? 'open' : 'closed'}; path=/; max-age=31536000; samesite=lax`;
    }, [isOpen]);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (!(event.ctrlKey || event.metaKey) || event.altKey) {
                return;
            }

            const key = event.key.toLowerCase();

            if (key === 'k') {
                event.preventDefault();
                // Never on top of a form someone is filling in.
                setDialog((current) => {
                    if (current === 'search') {
                        return null;
                    }

                    return document.querySelector('[role=dialog]')
                        ? current
                        : 'search';
                });
            } else if (key === 'b') {
                event.preventDefault();
                setIsOpen((current) => !current);
            }
        }

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const dialogState = (name: OpenDialog) => ({
        open: dialog === name,
        onOpenChange: (open: boolean) => setDialog(open ? name : null),
    });
    const label = cn('truncate', !isOpen && 'md:hidden');
    const row = cn(
        'group relative flex items-center rounded-md transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'md:h-11 md:gap-3 md:px-3 md:text-base md:[@media(max-height:44rem)]:h-10',
        !isOpen && 'md:w-11 md:justify-center md:px-0',
    );
    const ToggleIcon = isOpen ? PanelLeftClose : PanelLeftOpen;

    return (
        <>
            {/* A tab bar at the bottom of a phone, a sidebar on a wider screen. */}
            <div
                className={cn(
                    'fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:flex md:flex-col md:border-t-0 md:border-r md:pb-0',
                    // A phone on its side is shorter than the sidebar, even with the lower rows.
                    'md:[@media(max-height:39rem)]:overflow-x-hidden md:[@media(max-height:39rem)]:overflow-y-auto',
                    isOpen ? 'md:w-68' : 'md:w-19',
                )}
            >
                <Awning className="hidden h-5 shrink-0 md:block" />

                <div
                    className={cn(
                        'hidden items-center gap-3 px-4 pt-5 pb-6 md:flex [@media(max-height:44rem)]:py-3',
                        !isOpen && 'flex-col',
                    )}
                >
                    <AppLogoIcon className="size-10 shrink-0" />
                    <span
                        className={cn(
                            'line-clamp-2 min-w-0 flex-1 text-base leading-5 font-medium',
                            !isOpen && 'md:hidden',
                        )}
                    >
                        {user.store?.name ?? props.name}
                    </span>
                    <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={isOpen ? 'Close sidebar' : 'Open sidebar'}
                        onClick={() => setIsOpen(!isOpen)}
                        className={cn(
                            row,
                            'justify-center text-muted-foreground hover:bg-muted hover:text-foreground md:w-11 md:px-0',
                        )}
                    >
                        <ToggleIcon className="size-5" />
                        <Hint always>
                            {isOpen ? 'Close sidebar' : 'Open sidebar'}{' '}
                            <kbd>Ctrl B</kbd>
                        </Hint>
                    </button>
                </div>

                <div className="mb-6 hidden px-4 md:block">
                    <button
                        type="button"
                        aria-label="Search"
                        onClick={() => setDialog('search')}
                        className={cn(
                            row,
                            'w-full border text-muted-foreground hover:bg-muted',
                        )}
                    >
                        <Search className="size-5 shrink-0" />
                        <span className={cn('flex-1 text-left', label)}>
                            Search
                        </span>
                        <kbd className={label}>Ctrl K</kbd>
                        <Hint always={false} isOpen={isOpen}>
                            Search <kbd>Ctrl K</kbd>
                        </Hint>
                    </button>
                </div>

                <nav
                    aria-label="Main"
                    className="flex md:flex-col md:gap-1 md:px-4"
                >
                    {[
                        ...items,
                        // Everything that does not fit in the tabs of a phone.
                        { title: 'More', href: account(), icon: Menu },
                    ].map(({ title, href, icon: Icon, count, isTab }) => {
                        const isMore = title === 'More';
                        const isCurrent = isMore
                            ? !current?.isTab
                            : href.url === current?.href.url;

                        return (
                            <Link
                                key={title}
                                href={href}
                                aria-current={isCurrent ? 'page' : undefined}
                                className={cn(
                                    row,
                                    'h-16 flex-1 flex-col justify-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground md:flex-none md:flex-row md:hover:bg-muted',
                                    isOpen && 'md:justify-start',
                                    isCurrent &&
                                        'text-primary hover:text-primary md:bg-primary/8 md:hover:bg-primary/8',
                                    isMore && 'md:hidden',
                                    !isMore && !isTab && 'max-md:hidden',
                                )}
                            >
                                <Icon className="size-5 shrink-0" />
                                <span className={label}>{title}</span>
                                {Boolean(count) && (
                                    <span
                                        className={cn(
                                            'absolute top-2 left-1/2 ml-2 min-w-5 rounded-full bg-low px-1.5 text-center text-xs leading-5 font-medium text-low-foreground tabular-nums md:text-xs',
                                            isOpen &&
                                                'md:static md:ml-auto md:text-sm md:leading-6',
                                            !isOpen &&
                                                'md:top-0 md:-right-1 md:left-auto md:ml-0',
                                        )}
                                    >
                                        {count}
                                        <span className="sr-only">
                                            {' '}
                                            to restock
                                        </span>
                                    </span>
                                )}
                                <Hint isOpen={isOpen}>{title}</Hint>
                            </Link>
                        );
                    })}
                </nav>

                <div className="md:mt-auto md:px-4 md:py-2">
                    {/* The button to pay has this place while someone is selling. */}
                    {!url.startsWith(create.url()) && (
                        <InstallButton
                            className={cn(
                                row,
                                // Floats above the tabs of a phone.
                                'h-12 gap-2 border border-primary/20 bg-card px-4 font-medium text-primary hover:bg-muted max-md:absolute max-md:bottom-full max-md:left-4 max-md:mb-4 max-md:rounded-full max-md:shadow-lg',
                                isOpen && 'md:w-full',
                            )}
                        >
                            <Download className="size-5 shrink-0" />
                            <span className={label}>Install app</span>
                            <Hint isOpen={isOpen}>Install app</Hint>
                        </InstallButton>
                    )}
                </div>

                <div className="hidden border-t p-4 md:block">
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            aria-label={`Account menu for ${user.name}`}
                            className={cn(
                                row,
                                'w-full text-left hover:bg-muted data-[state=open]:bg-muted md:h-14 md:px-2',
                            )}
                        >
                            <Initials name={user.name} />
                            <span className={cn('min-w-0 flex-1', label)}>
                                <span className="block truncate font-medium">
                                    {user.name}
                                </span>
                                <span className="block text-sm text-muted-foreground capitalize">
                                    {user.role}
                                </span>
                            </span>
                            <ChevronsUpDown
                                className={cn(
                                    'size-4 shrink-0 text-muted-foreground',
                                    label,
                                )}
                            />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent side="top" align="start">
                            <DropdownMenuItem
                                onSelect={() => router.visit(account())}
                            >
                                <CircleUser />
                                Account
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onSelect={() => setDialog('password')}
                            >
                                <KeyRound />
                                Change password
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onSelect={() => router.visit(logout())}
                            >
                                <LogOut />
                                Log out
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <main
                className={cn(
                    'px-5 pt-8 pb-32 md:px-10 md:pt-12 md:pb-16',
                    isOpen ? 'md:ml-68' : 'md:ml-19',
                )}
            >
                {/* A container, because the open sidebar takes room that a screen width does not show. */}
                <div className="@container mx-auto max-w-[1440px]">
                    {children}
                </div>
            </main>

            <CommandPalette
                {...dialogState('search')}
                hasProducts={user.role !== 'owner'}
                actions={[
                    ...items.map(({ title, href, icon }) => ({
                        title,
                        icon,
                        onSelect: () => router.visit(href),
                    })),
                    ...(isAdmin
                        ? [
                              {
                                  title: 'Add product',
                                  icon: Plus,
                                  onSelect: () => setDialog('product'),
                              },
                          ]
                        : []),
                    {
                        title: 'Change password',
                        icon: KeyRound,
                        onSelect: () => setDialog('password'),
                    },
                    {
                        title: 'Log out',
                        icon: LogOut,
                        onSelect: () => router.visit(logout()),
                    },
                ]}
            />
            {isAdmin && <ProductDialog {...dialogState('product')} />}
            <PasswordDialog {...dialogState('password')} />
        </>
    );
}

/** The name of an icon, beside a closed sidebar. */
function Hint({
    children,
    always = false,
    isOpen = false,
}: {
    children: ReactNode;
    always?: boolean;
    isOpen?: boolean;
}) {
    if (isOpen && !always) {
        return null;
    }

    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute left-full z-30 ml-3 hidden items-center gap-2 rounded-md bg-foreground px-3 py-2 text-sm font-medium whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:flex [&_kbd]:border-background/30 [&_kbd]:bg-transparent [&_kbd]:text-background"
        >
            {children}
        </span>
    );
}
