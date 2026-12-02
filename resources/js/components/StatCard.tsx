import type { LucideIcon } from 'lucide-react';

interface Props {
    icon: LucideIcon;
    value: number;
    label: string;
}

export default function StatCard({ icon: Icon, value, label }: Props) {
    return (
        <div className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs transition hover:border-neutral-300 hover:shadow-sm">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
            </span>
            <div className="min-w-0">
                <p className="text-[28px] leading-none font-semibold tracking-tight text-neutral-950 tabular-nums">
                    {String(value).padStart(2, '0')}
                </p>
                <p className="mt-2 truncate text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                    {label}
                </p>
            </div>
        </div>
    );
}
