import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useLabels } from '../lib/labels';
import type { IssueSummary } from '../types/issue';
import Avatar from './Avatar';
import { PriorityLabel, StatusBadge } from './IssueBadges';

interface Props {
    issue: IssueSummary;
    /** Defaults to the key in the issue's reference, for lists that span projects. */
    projectKey?: string;
}

export default function IssueRow({ issue, projectKey }: Props) {
    const labels = useLabels();
    const key = projectKey ?? issue.reference.slice(0, issue.reference.lastIndexOf('-'));

    return (
        <Link
            href={`/projects/${key}/issues/${issue.number}`}
            className="group flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs transition hover:-translate-y-px hover:border-brand-200 hover:shadow-md hover:shadow-brand-900/5 sm:flex-nowrap sm:px-6"
        >
            <span className="w-20 shrink-0 font-mono text-[13px] font-medium text-neutral-500 group-hover:text-brand-700">
                {issue.reference}
            </span>

            <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-medium text-neutral-950">{issue.title}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600">
                        {labels.category(issue.category)}
                    </span>
                    <PriorityLabel priority={issue.priority} />
                </div>
            </div>

            <StatusBadge status={issue.status} />

            <span className="flex w-40 items-center justify-end gap-2 text-sm text-neutral-600">
                {issue.assignee ? (
                    <>
                        <span className="truncate">{issue.assignee}</span>
                        <Avatar name={issue.assignee} size="sm" />
                    </>
                ) : (
                    <span className="text-neutral-400">—</span>
                )}
            </span>

            <ChevronRight
                className="hidden size-5 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600 sm:block"
                aria-hidden
            />
        </Link>
    );
}
