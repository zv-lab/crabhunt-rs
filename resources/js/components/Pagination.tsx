import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTrans } from '../lib/i18n';
import type { Paginated } from '../types/pagination';

const pageClass =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm font-medium transition';

export default function Pagination({ page }: { page: Paginated<unknown> }) {
    const t = useTrans();

    if (page.last_page <= 1) {
        return null;
    }

    // The first and last links are "previous" and "next"; their labels are HTML, so this draws its own.
    const numbers = page.links.slice(1, -1);

    const step = (url: string | null, label: string, icon: typeof ChevronLeft) => {
        const Icon = icon;
        const content = (
            <>
                {icon === ChevronLeft && <Icon className="size-4" aria-hidden />}
                <span className="hidden sm:inline">{label}</span>
                {icon === ChevronRight && <Icon className="size-4" aria-hidden />}
            </>
        );

        return url ? (
            <Link
                href={url}
                preserveState
                aria-label={label}
                className={`${pageClass} gap-1 border border-neutral-200 bg-white text-neutral-700 shadow-xs hover:border-neutral-300 hover:text-neutral-950`}
            >
                {content}
            </Link>
        ) : (
            <span aria-hidden className={`${pageClass} gap-1 border border-neutral-100 text-neutral-300`}>
                {content}
            </span>
        );
    };

    return (
        <nav aria-label={t('Pagination')} className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-neutral-500">
                {t('Showing :from–:to of :total', {
                    from: String(page.from ?? 0),
                    to: String(page.to ?? 0),
                    total: String(page.total),
                })}
            </p>
            <div className="flex items-center gap-1.5">
                {step(page.prev_page_url, t('Previous'), ChevronLeft)}
                {numbers.map((link, index) =>
                    link.url ? (
                        <Link
                            key={index}
                            href={link.url}
                            preserveState
                            aria-current={link.active ? 'page' : undefined}
                            className={`${pageClass} ${
                                link.active
                                    ? 'bg-brand-600 text-white shadow-sm'
                                    : 'text-neutral-600 hover:bg-neutral-100'
                            }`}
                        >
                            {link.label}
                        </Link>
                    ) : (
                        <span key={index} className={`${pageClass} text-neutral-400`}>
                            …
                        </span>
                    ),
                )}
                {step(page.next_page_url, t('Next'), ChevronRight)}
            </div>
        </nav>
    );
}
