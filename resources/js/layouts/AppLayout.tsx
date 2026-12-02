import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import LocaleSwitcher from '../components/LocaleSwitcher';
import { useTrans } from '../lib/i18n';

interface Props {
    title: string;
    children: ReactNode;
}

export default function AppLayout({ title, children }: Props) {
    const { name, auth } = usePage().props;
    const t = useTrans();

    return (
        <div className="min-h-screen bg-stone-100">
            <Head title={title} />
            <header className="border-b border-stone-200 bg-white">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
                    <div className="flex items-center gap-8">
                        <Link href="/" className="flex items-center gap-2 font-semibold text-stone-900">
                            <span aria-hidden>🦀</span>
                            {name}
                        </Link>
                        <nav className="flex items-center gap-4 text-sm">
                            <Link href="/projects" className="font-medium text-stone-700 hover:text-orange-600">
                                {t('Projects')}
                            </Link>
                        </nav>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                        <LocaleSwitcher />
                        <span className="text-stone-600">{auth.user?.name}</span>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            className="cursor-pointer font-medium text-stone-700 hover:text-orange-600"
                        >
                            {t('Log out')}
                        </Link>
                    </div>
                </div>
            </header>
            <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
        </div>
    );
}
