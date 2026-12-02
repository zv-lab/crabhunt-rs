import { Head, Link, usePage } from '@inertiajs/react';
import { Bug, FolderKanban, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import Avatar from '../components/Avatar';
import LocaleSwitcher from '../components/LocaleSwitcher';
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
    const { name, auth } = usePage().props;
    const url = usePage().url;
    const t = useTrans();
    const [menuOpen, setMenuOpen] = useState(false);

    const navigation = [
        { label: t('Dashboard'), href: '/', icon: LayoutDashboard, active: url === '/' },
        { label: t('Projects'), href: '/projects', icon: FolderKanban, active: url.startsWith('/projects') },
    ];

    return (
        <div className="flex min-h-screen bg-white text-neutral-900">
            <Head title={title} />

            {menuOpen && (
                <button
                    type="button"
                    aria-label={t('Close menu')}
                    onClick={() => setMenuOpen(false)}
                    className="fixed inset-0 z-30 bg-neutral-950/30 lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-neutral-200 bg-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
                    menuOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-5">
                    <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                            <Bug className="size-5" aria-hidden />
                        </span>
                        {name}
                    </Link>
                    <button
                        type="button"
                        aria-label={t('Close menu')}
                        onClick={() => setMenuOpen(false)}
                        className="cursor-pointer text-neutral-500 lg:hidden"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                <nav className="flex flex-1 flex-col gap-1 p-4">
                    {navigation.map(({ label, href, icon: Icon, active }) => (
                        <Link
                            key={href}
                            href={href}
                            className={`flex items-center gap-4 rounded-lg px-3 py-2.5 text-[15px] font-medium ${
                                active ? 'bg-brand-50 text-brand-700' : 'text-neutral-800 hover:bg-neutral-100'
                            }`}
                        >
                            <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                            {label}
                        </Link>
                    ))}
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="mt-2 flex cursor-pointer items-center gap-4 rounded-lg px-3 py-2.5 text-[15px] font-medium text-neutral-800 hover:bg-neutral-100"
                    >
                        <LogOut className="size-5" strokeWidth={1.75} aria-hidden />
                        {t('Log out')}
                    </Link>
                </nav>

                {auth.user && (
                    <div className="flex items-center gap-3 border-t border-neutral-200 px-5 py-4">
                        <Avatar name={auth.user.name} />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{auth.user.name}</p>
                            <p className="truncate text-xs text-neutral-500">{auth.user.email}</p>
                        </div>
                    </div>
                )}
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-neutral-200 bg-white/90 px-4 backdrop-blur lg:px-10">
                    <button
                        type="button"
                        aria-label={t('Open menu')}
                        onClick={() => setMenuOpen(true)}
                        className="cursor-pointer text-neutral-700 lg:hidden"
                    >
                        <Menu className="size-6" />
                    </button>

                    <nav className="flex h-full min-w-0 items-stretch gap-6 overflow-x-auto">
                        {tabs.map((tab) => (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                className={`flex items-center border-b-2 text-[15px] font-medium whitespace-nowrap ${
                                    tab.active
                                        ? 'border-brand-600 text-brand-600'
                                        : 'border-transparent text-neutral-800 hover:text-brand-600'
                                }`}
                            >
                                {tab.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="ml-auto flex items-center gap-4">
                        <LocaleSwitcher />
                        {auth.user && (
                            <div className="hidden items-center gap-3 border-l border-neutral-300 pl-4 sm:flex">
                                <Avatar name={auth.user.name} size="sm" />
                                <span className="text-sm font-medium">{auth.user.name}</span>
                            </div>
                        )}
                    </div>
                </header>

                <main className="flex-1">{children}</main>
            </div>
        </div>
    );
}
