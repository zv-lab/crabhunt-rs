import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export interface Tab {
    label: string;
    href: string;
    active?: boolean;
}

interface Props {
    title: string;
    /** A line above the title, such as an issue's reference and who opened it. */
    eyebrow?: ReactNode;
    actions?: ReactNode;
    /** Sections of the same thing, such as a project's issues, members and settings. */
    tabs?: Tab[];
    children?: ReactNode;
}

export default function PageHeader({ title, eyebrow, actions, tabs = [], children }: Props) {
    return (
        <div
            className={`border-b border-neutral-200/80 bg-[radial-gradient(ellipse_70%_120%_at_0%_0%,var(--color-brand-50),transparent_70%)] px-4 pt-9 sm:px-6 lg:px-10 ${
                tabs.length > 0 ? 'pb-0' : 'pb-8'
            }`}
        >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    {eyebrow}
                    <h1 className="text-[28px] break-words text-balance leading-tight font-semibold tracking-tight text-neutral-950 sm:text-[32px]">
                        {title}
                    </h1>
                    {children}
                </div>
                {actions && <div className="flex shrink-0 items-center gap-2.5 print:hidden">{actions}</div>}
            </div>

            {tabs.length > 0 && (
                <nav className="-mb-px mt-6 flex gap-7 print:hidden overflow-x-auto [scrollbar-width:none]">
                    {tabs.map((tab) => (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            aria-current={tab.active ? 'page' : undefined}
                            className={`border-b-2 pb-3 text-[15px] whitespace-nowrap transition ${
                                tab.active
                                    ? 'border-brand-600 font-medium text-neutral-950'
                                    : 'border-transparent text-neutral-500 hover:border-neutral-300 hover:text-neutral-950'
                            }`}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </nav>
            )}
        </div>
    );
}
