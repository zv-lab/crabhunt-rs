import type { LucideIcon } from 'lucide-react';

interface Props {
    icon: LucideIcon;
    value: number;
    label: string;
}

export default function StatCard({ icon: Icon, value, label }: Props) {
    return (
        <div className="flex items-center gap-4 rounded-2xl border-2 border-neutral-200 bg-white px-6 py-5">
            <Icon className="size-8 shrink-0 text-neutral-900" strokeWidth={1.75} aria-hidden />
            <div>
                <p className="text-3xl leading-none font-medium text-neutral-900 tabular-nums">
                    {String(value).padStart(2, '0')}
                </p>
                <p className="mt-1.5 text-xs font-medium tracking-wide text-neutral-500 uppercase">{label}</p>
            </div>
        </div>
    );
}
