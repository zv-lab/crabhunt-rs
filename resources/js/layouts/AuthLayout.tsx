import { Head, usePage } from '@inertiajs/react';
import { Bug, Check } from 'lucide-react';
import type { ReactNode } from 'react';
import LocaleSwitcher from '../components/LocaleSwitcher';
import { useTrans } from '../lib/i18n';

interface Props {
    title: string;
    subtitle?: string;
    children: ReactNode;
}

export default function AuthLayout({ title, subtitle, children }: Props) {
    const { name, status } = usePage().props;
    const t = useTrans();

    const highlights = [
        t('Projects with viewer, reporter, developer and manager roles'),
        t('Log in with your password or your company SSO'),
        t('Available in English and Indonesian'),
    ];

    return (
        <div className="grid min-h-screen bg-white lg:grid-cols-2">
            <Head title={title} />

            <aside className="relative hidden overflow-hidden bg-brand-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
                <div aria-hidden className="absolute -top-24 -right-24 size-96 rounded-full bg-brand-500 blur-3xl" />
                <div
                    aria-hidden
                    className="absolute -bottom-32 -left-16 size-96 rounded-full bg-brand-900/60 blur-3xl"
                />

                <div className="relative flex items-center gap-3 text-xl font-bold tracking-tight">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-white text-brand-600">
                        <Bug className="size-6" aria-hidden />
                    </span>
                    {name}
                </div>

                <div className="relative max-w-md">
                    <h2 className="text-4xl leading-tight font-medium tracking-tight">
                        {t('Hunt down every bug, together.')}
                    </h2>
                    <ul className="mt-8 flex flex-col gap-4 text-brand-100">
                        {highlights.map((highlight) => (
                            <li key={highlight} className="flex items-start gap-3">
                                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                                    <Check className="size-3.5" aria-hidden />
                                </span>
                                {highlight}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="relative text-sm text-brand-200">{t('Open source, built with Laravel for Rust.')}</p>
            </aside>

            <main className="flex flex-col px-6 py-6 sm:px-12">
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-lg font-bold tracking-tight lg:invisible">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                            <Bug className="size-5" aria-hidden />
                        </span>
                        {name}
                    </span>
                    <LocaleSwitcher />
                </div>

                <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 py-12">
                    <div>
                        <h1 className="text-3xl font-medium tracking-tight text-neutral-950">{title}</h1>
                        {subtitle && <p className="mt-2 text-neutral-500">{subtitle}</p>}
                    </div>

                    {status && (
                        <p
                            role="status"
                            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
                        >
                            {t(status)}
                        </p>
                    )}

                    {children}
                </div>
            </main>
        </div>
    );
}
