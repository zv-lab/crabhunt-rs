import { Head, Link, router, usePage } from '@inertiajs/react';
import { Bell, FolderKanban, LayoutDashboard, Menu, Settings, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import AnnouncementBanner from '../components/AnnouncementBanner';
import Breadcrumbs, { type Crumb } from '../components/Breadcrumbs';
import Logo from '../components/Logo';
import UserMenu from '../components/UserMenu';
import { useTrans } from '../lib/i18n';

interface Props {
    /** The browser tab's title. */
    title: string;
    /** Where the page sits, for pages below the ones in the sidebar. */
    breadcrumbs?: Crumb[];
    children: ReactNode;
}

export default function AppLayout({ title, breadcrumbs = [], children }: Props) {
    const { auth } = usePage().props;
    const url = usePage().url;
    const t = useTrans();
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        if (!menuOpen) return;

        const escape = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false);
        document.addEventListener('keydown', escape);
        const leave = router.on('start', () => setMenuOpen(false));

        return () => {
            document.removeEventListener('keydown', escape);
            leave();
        };
    }, [menuOpen]);

    const navigation = [
        { label: t('Dashboard'), href: '/', icon: LayoutDashboard, active: url === '/' },
        { label: t('Projects'), href: '/projects', icon: FolderKanban, active: url.startsWith('/projects') },
        ...(auth.user?.is_admin
            ? [{ label: t('Manage'), href: '/manage', icon: Settings, active: url.startsWith('/manage') }]
            : []),
    ];

    return (
        <div className="flex min-h-screen bg-white">
            <Head title={title} />

            <div
                aria-hidden
                onClick={() => setMenuOpen(false)}
                className={`fixed inset-0 z-30 bg-neutral-950/30 backdrop-blur-[2px] transition-opacity lg:hidden ${
                    menuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
                }`}
            />

            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col print:hidden border-r border-neutral-200/80 bg-neutral-50/70 backdrop-blur-md transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:backdrop-blur-none ${
                    menuOpen ? 'translate-x-0 bg-white shadow-2xl' : '-translate-x-full'
                }`}
            >
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-200/80 px-5">
                    <Link href="/" className="rounded-lg">
                        <Logo />
                    </Link>
                    <button
                        type="button"
                        aria-label={t('Close menu')}
                        onClick={() => setMenuOpen(false)}
                        className="cursor-pointer rounded-md p-1 text-neutral-500 transition hover:bg-neutral-100 lg:hidden"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                <nav aria-label={t('Main')} className="flex flex-col gap-1 p-3">
                    {navigation.map(({ label, href, icon: Icon, active }) => (
                        <Link
                            key={href}
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition ${
                                active
                                    ? 'bg-white font-medium text-neutral-950 shadow-xs ring-1 ring-neutral-200/80'
                                    : 'text-neutral-600 hover:bg-neutral-200/50 hover:text-neutral-950'
                            }`}
                        >
                            <Icon
                                className={`size-[18px] ${active ? 'text-brand-600' : 'text-neutral-400 group-hover:text-neutral-600'}`}
                                strokeWidth={1.75}
                                aria-hidden
                            />
                            {label}
                        </Link>
                    ))}
                </nav>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="print:hidden sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-neutral-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-10">
                    <button
                        type="button"
                        aria-label={t('Open menu')}
                        onClick={() => setMenuOpen(true)}
                        className="-ml-1 cursor-pointer rounded-md p-1 text-neutral-700 transition hover:bg-neutral-100 lg:hidden"
                    >
                        <Menu className="size-6" />
                    </button>
                    <Link href="/" className="rounded-lg sm:hidden">
                        <Logo />
                    </Link>

                    {breadcrumbs.length > 0 && (
                        <div className="hidden min-w-0 sm:block">
                            <Breadcrumbs crumbs={breadcrumbs} />
                        </div>
                    )}

                    {auth.user && (
                        <div className="ml-auto flex items-center gap-2">
                            <Link
                                href="/notifications"
                                aria-label={
                                    auth.unread > 0
                                        ? t(':count unread notifications', { count: String(auth.unread) })
                                        : t('Notifications')
                                }
                                aria-current={url.startsWith('/notifications') ? 'page' : undefined}
                                title={t('Notifications')}
                                className="relative grid size-10 place-items-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 aria-[current=page]:text-brand-600"
                            >
                                <Bell className="size-5" strokeWidth={1.75} aria-hidden />
                                {auth.unread > 0 && (
                                    <span className="absolute top-0.5 right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                                        {auth.unread > 99 ? '99+' : auth.unread}
                                    </span>
                                )}
                            </Link>
                            <span aria-hidden className="h-6 w-px bg-neutral-200" />
                            <UserMenu />
                        </div>
                    )}
                </header>

                <AnnouncementBanner />
                <main className="flex-1">{children}</main>
            </div>
        </div>
    );
}
