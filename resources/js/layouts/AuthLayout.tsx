import { Head, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import LocaleSwitcher from '../components/LocaleSwitcher';
import { useTrans } from '../lib/i18n';

interface Props {
    title: string;
    children: ReactNode;
}

export default function AuthLayout({ title, children }: Props) {
    const { name, status } = usePage().props;
    const t = useTrans();

    return (
        <div className="relative flex min-h-screen items-center justify-center bg-stone-100 px-4 py-12">
            <Head title={title} />
            <div className="absolute top-4 right-4">
                <LocaleSwitcher />
            </div>
            <main className="flex w-full max-w-sm flex-col gap-6">
                <div className="flex flex-col items-center gap-1 text-center">
                    <span className="text-4xl" aria-hidden>
                        🦀
                    </span>
                    <p className="text-sm font-semibold tracking-wide text-orange-600 uppercase">{name}</p>
                    <h1 className="text-xl font-semibold text-stone-900">{title}</h1>
                </div>

                {status && (
                    <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
                        {t(status)}
                    </p>
                )}

                <div className="flex flex-col gap-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
                    {children}
                </div>
            </main>
        </div>
    );
}
