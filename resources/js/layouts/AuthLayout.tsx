import { Head, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import Avatar from '../components/Avatar';
import { StatusBadge } from '../components/IssueBadges';
import LocaleSwitcher from '../components/LocaleSwitcher';
import Logo from '../components/Logo';
import { useTrans } from '../lib/i18n';
import type { Status } from '../types/issue';

interface Props {
    title: string;
    subtitle?: string;
    children: ReactNode;
}

export default function AuthLayout({ title, subtitle, children }: Props) {
    const { name, status } = usePage().props;
    const t = useTrans();

    // One issue's way through the workflow, as the app shows it: the reporter has the last word.
    const story: { name: string; text: string; status: Status }[] = [
        { name: 'Dina Pratiwi', text: t(':name reported it', { name: 'Dina' }), status: 'new' },
        { name: 'Raka Aditya', text: t(':name started work', { name: 'Raka' }), status: 'in_progress' },
        { name: 'Raka Aditya', text: t(':name marked it resolved', { name: 'Raka' }), status: 'resolved' },
        { name: 'Dina Pratiwi', text: t(':name confirmed the fix', { name: 'Dina' }), status: 'closed' },
    ];

    return (
        <div className="grid min-h-screen bg-white lg:grid-cols-2">
            <Head title={title} />

            <aside className="relative hidden overflow-hidden bg-linear-to-br from-brand-600 via-brand-700 to-brand-900 lg:flex">
                <div
                    aria-hidden
                    className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]"
                />
                <div
                    aria-hidden
                    className="absolute top-1/2 left-1/2 size-[36rem] -translate-1/2 rounded-full bg-brand-400/25 blur-[120px]"
                />

                <div className="relative flex w-full flex-col items-center justify-between p-10 text-center xl:p-12">
                    <header className="flex w-full items-center justify-between gap-4">
                        <span className="rounded-2xl bg-white/10 py-2 pr-4 pl-3 ring-1 ring-white/15 backdrop-blur-sm">
                            <Logo inverted />
                        </span>
                        <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-brand-100 ring-1 ring-white/15">
                            <span className="size-1.5 rounded-full bg-emerald-400" />
                            {t('Open source')}
                        </span>
                    </header>

                    <div className="flex w-full max-w-md flex-col items-center gap-12">
                        <div>
                            <h2 className="text-[40px] leading-[1.1] font-semibold tracking-tight text-balance text-white">
                                {t('Hunt down every bug, together.')}
                            </h2>
                            <p className="mx-auto mt-4 max-w-sm text-[17px] leading-relaxed text-balance text-brand-100/90">
                                {t('Report it, fix it, and let the reporter confirm it is gone.')}
                            </p>
                        </div>

                        <div aria-hidden className="relative w-full text-left">
                            <div className="absolute inset-x-6 -bottom-3 h-full rounded-2xl bg-white/25" />
                            <div className="absolute inset-x-12 -bottom-6 h-full rounded-2xl bg-white/10" />
                            <figure className="relative rounded-2xl bg-white p-5 shadow-2xl ring-1 shadow-brand-950/40 ring-white/20">
                                <div className="flex items-start justify-between gap-4 border-b border-neutral-100 pb-4">
                                    <div className="min-w-0">
                                        <p className="font-mono text-xs font-medium text-neutral-500">CRAB-42</p>
                                        <p className="mt-1 font-semibold text-neutral-950">
                                            {t('Checkout button stays disabled on Safari')}
                                        </p>
                                    </div>
                                    <StatusBadge status="closed" />
                                </div>
                                <ol className="relative mt-4 flex flex-col gap-3.5">
                                    <span className="absolute top-3 bottom-3 left-[9px] w-px bg-neutral-200" />
                                    {story.map(({ name, text, status }) => (
                                        <li key={status} className="relative flex items-center gap-3 text-sm">
                                            <Avatar name={name} size="xs" className="ring-4 ring-white" />
                                            <span className="flex-1 text-neutral-700">{text}</span>
                                            <StatusBadge status={status} />
                                        </li>
                                    ))}
                                </ol>
                            </figure>
                        </div>
                    </div>

                    <p className="w-full text-left text-sm text-brand-200/80">{t('Built with Laravel for Rust.')}</p>
                </div>
            </aside>

            <main className="flex flex-col bg-neutral-50 px-5 py-6 sm:px-10">
                <header className="flex items-center justify-between">
                    <span className="lg:hidden">
                        <Logo />
                    </span>
                    <span className="ml-auto">
                        <LocaleSwitcher />
                    </span>
                </header>

                <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-12">
                    <div className="flex flex-col gap-7 rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xl shadow-neutral-950/5 sm:p-9">
                        <div className="flex flex-col items-center gap-2 text-center">
                            <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-neutral-950">
                                {title}
                            </h1>
                            {subtitle && <p className="text-[15px] leading-relaxed text-neutral-500">{subtitle}</p>}
                        </div>

                        {status && (
                            <p
                                role="status"
                                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
                            >
                                {t(status)}
                            </p>
                        )}

                        {children}
                    </div>
                </div>

                <footer className="text-center text-[13px] text-neutral-400">
                    © {new Date().getFullYear()} {name}
                </footer>
            </main>
        </div>
    );
}
