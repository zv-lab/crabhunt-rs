import { Head, usePage } from '@inertiajs/react';
import { FolderKanban, KeyRound, Languages } from 'lucide-react';
import type { ReactNode } from 'react';
import LocaleSwitcher from '../components/LocaleSwitcher';
import Logo from '../components/Logo';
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
        {
            icon: FolderKanban,
            title: t('Projects and roles'),
            text: t('Give every member viewer, reporter, developer or manager access.'),
        },
        {
            icon: KeyRound,
            title: t('Password or SSO'),
            text: t("Log in with email or your organization's OpenID Connect provider."),
        },
        {
            icon: Languages,
            title: t('English and Indonesian'),
            text: t('Switch the language at any time.'),
        },
    ];

    return (
        <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <Head title={title} />

            <aside className="relative hidden overflow-hidden bg-linear-to-br from-brand-600 via-brand-700 to-brand-900 lg:flex">
                <div
                    aria-hidden
                    className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black_20%,transparent_70%)]"
                />
                <div
                    aria-hidden
                    className="absolute -right-40 -bottom-40 size-[32rem] rounded-full bg-brand-400/25 blur-[120px]"
                />

                <div className="relative flex w-full flex-col justify-between p-12 xl:p-16">
                    <Logo inverted />

                    <div className="max-w-md">
                        <h2 className="text-[40px] leading-[1.1] font-semibold tracking-tight text-balance text-white">
                            {t('Hunt down every bug, together.')}
                        </h2>
                        <p className="mt-4 text-[17px] leading-relaxed text-brand-100/90">
                            {t('An open source bug tracker for teams who ship.')}
                        </p>

                        <ul className="mt-10 flex flex-col gap-3">
                            {highlights.map(({ icon: Icon, title: heading, text }) => (
                                <li
                                    key={heading}
                                    className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm"
                                >
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                                        <Icon className="size-[18px]" aria-hidden />
                                    </span>
                                    <span>
                                        <span className="block text-[15px] font-medium text-white">{heading}</span>
                                        <span className="mt-0.5 block text-sm leading-relaxed text-brand-100/80">
                                            {text}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <p className="text-sm text-brand-200/80">{t('Open source, built with Laravel for Rust.')}</p>
                </div>
            </aside>

            <main className="flex flex-col px-6 py-6 sm:px-10">
                <header className="flex items-center justify-between">
                    <span className="lg:hidden">
                        <Logo />
                    </span>
                    <span className="ml-auto">
                        <LocaleSwitcher />
                    </span>
                </header>

                <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center gap-8 py-14">
                    <div className="flex flex-col gap-2">
                        <h1 className="text-[32px] leading-tight font-semibold tracking-tight text-neutral-950">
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

                <footer className="text-center text-[13px] text-neutral-400">
                    © {new Date().getFullYear()} {name}
                </footer>
            </main>
        </div>
    );
}
