import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

export interface Crumb {
    label: string;
    href?: string;
}

interface Props {
    title: string;
    breadcrumbs?: Crumb[];
    actions?: ReactNode;
    children?: ReactNode;
}

export default function PageHeader({ title, breadcrumbs = [], actions, children }: Props) {
    return (
        <div className="relative border-b border-neutral-200/80 bg-[radial-gradient(ellipse_70%_120%_at_0%_0%,var(--color-brand-50),transparent_70%)] px-4 pt-9 pb-8 sm:px-6 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
                <div className="flex min-w-0 flex-col gap-2.5">
                    {breadcrumbs.length > 0 && (
                        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[13px]">
                            {breadcrumbs.map((crumb, index) => (
                                <span key={index} className="flex items-center gap-1.5">
                                    {index > 0 && <ChevronRight className="size-3.5 text-neutral-300" aria-hidden />}
                                    {crumb.href ? (
                                        <Link
                                            href={crumb.href}
                                            className="text-neutral-500 transition hover:text-brand-600"
                                        >
                                            {crumb.label}
                                        </Link>
                                    ) : (
                                        <span className="font-medium text-neutral-800">{crumb.label}</span>
                                    )}
                                </span>
                            ))}
                        </nav>
                    )}
                    <h1 className="truncate text-[28px] leading-tight font-semibold tracking-tight text-neutral-950 sm:text-[32px]">
                        {title}
                    </h1>
                    {children}
                </div>
                {actions && <div className="flex items-center gap-2.5">{actions}</div>}
            </div>
        </div>
    );
}
