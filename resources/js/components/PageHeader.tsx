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
        <div className="relative overflow-hidden border-b border-neutral-200 px-6 py-8 lg:px-10">
            <div
                aria-hidden
                className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-brand-100/60 blur-3xl"
            />
            <div className="relative flex flex-wrap items-end justify-between gap-6">
                <div className="flex min-w-0 flex-col gap-3">
                    <h1 className="truncate text-3xl font-medium tracking-tight text-neutral-950 lg:text-4xl">
                        {title}
                    </h1>
                    {breadcrumbs.length > 0 && (
                        <nav
                            aria-label="Breadcrumb"
                            className="flex flex-wrap items-center gap-1 text-sm text-neutral-500"
                        >
                            {breadcrumbs.map((crumb, index) => (
                                <span key={index} className="flex items-center gap-1">
                                    {index > 0 && <ChevronRight className="size-3.5" aria-hidden />}
                                    {crumb.href ? (
                                        <Link href={crumb.href} className="hover:text-brand-600">
                                            {crumb.label}
                                        </Link>
                                    ) : (
                                        <span className="text-neutral-700">{crumb.label}</span>
                                    )}
                                </span>
                            ))}
                        </nav>
                    )}
                    {children}
                </div>
                {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
        </div>
    );
}
