import { ArrowDown, ArrowUp, Bug, ChevronsUp, ListTodo, Minus, Sparkles, TrendingUp } from 'lucide-react';
import { useLabels } from '../lib/labels';
import type { Category, Priority, Severity, Status } from '../types/issue';

const statusStyles: Record<Status, string> = {
    new: 'bg-sky-50 text-sky-700 ring-sky-200',
    in_progress: 'bg-amber-50 text-amber-800 ring-amber-200',
    resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    closed: 'bg-neutral-100 text-neutral-600 ring-neutral-200',
};

export const statusDots: Record<Status, string> = {
    new: 'bg-sky-500',
    in_progress: 'bg-amber-500',
    resolved: 'bg-emerald-500',
    closed: 'bg-neutral-400',
};

export function StatusBadge({ status }: { status: Status }) {
    const labels = useLabels();

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${statusStyles[status]}`}
        >
            <span aria-hidden className={`size-1.5 rounded-full ${statusDots[status]}`} />
            {labels.status(status)}
        </span>
    );
}

const priorityIcons = { low: ArrowDown, normal: Minus, high: ArrowUp, urgent: ChevronsUp };

const priorityColors: Record<Priority, string> = {
    low: 'text-neutral-400',
    normal: 'text-neutral-500',
    high: 'text-orange-600',
    urgent: 'text-red-600',
};

export function PriorityIcon({ priority }: { priority: Priority }) {
    const Icon = priorityIcons[priority];

    return <Icon className={`size-3.5 shrink-0 ${priorityColors[priority]}`} strokeWidth={2.5} aria-hidden />;
}

export function PriorityLabel({ priority }: { priority: Priority }) {
    const labels = useLabels();

    return (
        <span className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap text-neutral-700">
            <PriorityIcon priority={priority} />
            {labels.priority(priority)}
        </span>
    );
}

const categoryIcons = { bug: Bug, feature: Sparkles, improvement: TrendingUp, task: ListTodo };

const categoryColors: Record<Category, string> = {
    bug: 'text-red-500',
    feature: 'text-violet-500',
    improvement: 'text-emerald-600',
    task: 'text-sky-600',
};

export function CategoryIcon({ category }: { category: Category }) {
    const Icon = categoryIcons[category];

    return <Icon className={`size-4 shrink-0 ${categoryColors[category]}`} strokeWidth={2} aria-hidden />;
}

const severityDots: Record<Severity, string> = {
    trivial: 'bg-neutral-300',
    minor: 'bg-sky-400',
    major: 'bg-orange-500',
    critical: 'bg-red-600',
};

export function SeverityDot({ severity }: { severity: Severity }) {
    return <span aria-hidden className={`mx-1 size-2 shrink-0 rounded-full ${severityDots[severity]}`} />;
}
