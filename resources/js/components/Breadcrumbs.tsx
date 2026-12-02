import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';

export interface Crumb {
    label: string;
    href?: string;
}

export default function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
    return (
        <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
                {crumbs.map((crumb, index) => (
                    <li key={index} className="flex min-w-0 items-center gap-1.5">
                        {index > 0 && <ChevronRight className="size-3.5 shrink-0 text-neutral-300" aria-hidden />}
                        {crumb.href ? (
                            <Link
                                href={crumb.href}
                                className="truncate rounded text-neutral-500 transition hover:text-neutral-950"
                            >
                                {crumb.label}
                            </Link>
                        ) : (
                            <span aria-current="page" className="truncate font-medium text-neutral-900">
                                {crumb.label}
                            </span>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
}
