import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';

interface Props {
    icon: LucideIcon;
    value: number;
    label: string;
    /** Where the number leads, such as the list it counts. */
    href?: string;
    /** Draws the eye when the number asks for something. */
    highlight?: boolean;
}

export default function StatCard({ icon: Icon, value, label, href, highlight = false }: Props) {
    const content = (
        <>
            <span
                className={`hidden size-12 shrink-0 items-center justify-center rounded-xl ring-1 sm:flex ${
                    highlight
                        ? 'bg-amber-50 text-amber-600 ring-amber-100'
                        : 'bg-brand-50 text-brand-600 ring-brand-100'
                }`}
            >
                <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
            </span>
            <div className="min-w-0">
                <p className="text-2xl leading-none sm:text-[28px] font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {String(value).padStart(2, '0')}
                </p>
                <p className="mt-2 line-clamp-2 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    {label}
                </p>
            </div>
        </>
    );
    const className = `flex items-center gap-4 rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 ${
        highlight ? 'border-amber-200' : 'border-neutral-200'
    } ${href ? 'hover:-translate-y-px hover:border-brand-200 hover:shadow-md hover:shadow-brand-900/5' : ''}`;

    return href ? (
        <Link href={href} className={className}>
            {content}
        </Link>
    ) : (
        <div className={className}>{content}</div>
    );
}
