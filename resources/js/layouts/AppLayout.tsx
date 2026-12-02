import { Head, Link, usePage } from '@inertiajs/react';
import { Bell, FolderKanban, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import Avatar from '../components/Avatar';
import LocaleSwitcher from '../components/LocaleSwitcher';
import Logo from '../components/Logo';
import { useTrans } from '../lib/i18n';

export interface Tab {
    label: string;
    href: string;
    active?: boolean;
}

interface Props {
    title: string;
    tabs?: Tab[];
    children: ReactNode;
}

export default function AppLayout({ title, tabs = [], children }: Props) {
    const { auth } = usePage().props;
    const url = usePage().url;
    const t = useTrans();
    const [menuOpen, setMenuOpen] = useState(false);

    const navigation = [
        { label: t('Dashboard'), href: '/', icon: LayoutDashboard, active: url === '/' },
        { label: t('Projects'), href: '/projects', icon: FolderKanban, active: url.startsWith('/projects') },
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
                className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-neutral-200/80 bg-white transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
                    menuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
                }`}
            >
                <div className="flex h-16 shrink-0 items-center justify-between px-6">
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

                <nav className="flex flex-1 flex-col gap-0.5 px-3 pt-4">
                    <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                        {t('Menu')}
                    </p>
                    {navigation.map(({ label, href, icon: Icon, active }) => (
                        <Link
                            key={href}
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] transition ${
                                active
                                    ? 'bg-brand-50 font-medium text-brand-700'
                                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-950'
                            }`}
                        >
                            {active && (
                                <span
                                    aria-hidden
                                    className="absolute inset-y-2 -left-3 w-1 rounded-r-full bg-brand-600"
                                />
                            )}
                            <Icon
                                className={`size-5 ${active ? 'text-brand-600' : 'text-neutral-400 group-hover:text-neutral-700'}`}
                                strokeWidth={1.75}
                                aria-hidden
                            />
                            {label}
                        </Link>
                    ))}
                </nav>

                {auth.user && (
                    <div className="m-3 flex items-center gap-3 rounded-xl border border-neutral-200/80 bg-neutral-50/60 p-3">
                        <Avatar name={auth.user.name} />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-neutral-900">{auth.user.name}</p>
                            <p className="truncate text-xs text-neutral-500">{auth.user.email}</p>
                        </div>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            aria-label={t('Log out')}
                            title={t('Log out')}
                            className="cursor-pointer rounded-md p-1.5 text-neutral-400 transition hover:bg-white hover:text-red-600 hover:shadow-xs"
                        >
                            <LogOut className="size-[18px]" strokeWidth={1.75} />
                        </Link>
                    </div>
                )}
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-4 border-b border-neutral-200/80 bg-white/80 px-4 backdrop-blur-md sm:px-6 lg:px-10">
                    <button
                        type="button"
                        aria-label={t('Open menu')}
                        onClick={() => setMenuOpen(true)}
                        className="-ml-1 cursor-pointer rounded-md p-1 text-neutral-700 transition hover:bg-neutral-100 lg:hidden"
                    >
                        <Menu className="size-6" />
                    </button>

                    {tabs.length > 0 ? (
                        <nav className="flex h-full min-w-0 items-stretch gap-7 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
                            {tabs.map((tab) => (
                                <Link
                                    key={tab.href}
                                    href={tab.href}
                                    aria-current={tab.active ? 'page' : undefined}
                                    className={`relative flex items-center text-[15px] whitespace-nowrap transition ${
                                        tab.active
                                            ? 'font-medium text-brand-600'
                                            : 'text-neutral-500 hover:text-neutral-950'
                                    }`}
                                >
                                    {tab.label}
                                    {tab.active && (
                                        <span
                                            aria-hidden
                                            className="absolute inset-x-0 bottom-0 h-0.5 rounded-t-full bg-brand-600"
                                        />
                                    )}
                                </Link>
                            ))}
                        </nav>
                    ) : (
                        <p className="truncate text-[15px] font-medium text-neutral-900">{title}</p>
                    )}

                    <div className="ml-auto flex items-center gap-4">
                        <LocaleSwitcher />
                        {auth.user && (
                            <Link
                                href="/notifications"
                                aria-label={
                                    auth.unread > 0
                                        ? t(':count unread notifications', { count: String(auth.unread) })
                                        : t('Notifications')
                                }
                                title={t('Notifications')}
                                className="relative grid size-9 place-items-center rounded-full text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
                            >
                                <Bell className="size-5" strokeWidth={1.75} aria-hidden />
                                {auth.unread > 0 && (
                                    <span className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                                        {auth.unread > 99 ? '99+' : auth.unread}
                                    </span>
                                )}
                            </Link>
                        )}
                        {auth.user && (
                            <div className="hidden items-center gap-3 border-l border-neutral-200 pl-4 sm:flex">
                                <div className="text-right leading-tight">
                                    <p className="text-sm font-medium text-neutral-900">{auth.user.name}</p>
                                    <p className="text-xs text-neutral-500">{auth.user.email}</p>
                                </div>
                                <Avatar name={auth.user.name} size="sm" />
                            </div>
                        )}
                    </div>
                </header>

                <main className="flex-1">{children}</main>
            </div>
        </div>
    );
}
