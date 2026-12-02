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
    /** A row inside a list card instead of a card of its own. */
    flat?: boolean;
    /** Leaves out the assignee, for lists that are all the viewer's own. */
    hideAssignee?: boolean;
}

export default function IssueRow({ issue, projectKey, flat = false, hideAssignee = false }: Props) {
    const labels = useLabels();
    const key = projectKey ?? issue.reference.slice(0, issue.reference.lastIndexOf('-'));

    const assignee = issue.assignee ? <Avatar name={issue.assignee} size="xs" /> : null;

    return (
        <Link
            href={`/projects/${key}/issues/${issue.number}`}
            className={`group flex items-center gap-5 transition ${
                flat
                    ? 'px-5 py-4 hover:bg-neutral-50/80 sm:px-6'
                    : 'rounded-2xl border border-neutral-200 bg-white p-4 shadow-xs hover:-translate-y-px hover:border-brand-200 hover:shadow-md hover:shadow-brand-900/5 sm:p-5 sm:px-6'
            }`}
        >
            <span className="hidden w-20 shrink-0 font-mono text-[13px] font-medium text-neutral-500 group-hover:text-brand-700 md:block">
                {issue.reference}
            </span>

            <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-[15px] font-medium text-neutral-950 md:line-clamp-1">{issue.title}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="font-mono text-xs font-medium text-neutral-500 md:hidden">{issue.reference}</span>
                    <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600">
                        {labels.category(issue.category)}
                    </span>
                    <PriorityLabel priority={issue.priority} />
                    <span className="md:hidden">
                        <StatusBadge status={issue.status} />
                    </span>
                    {!hideAssignee && assignee && <span className="ml-auto md:hidden">{assignee}</span>}
                </div>
            </div>

            <span className="hidden md:block">
                <StatusBadge status={issue.status} />
            </span>

            {!hideAssignee && (
                <span className="hidden w-40 items-center justify-end gap-2 text-sm text-neutral-600 md:flex">
                    {issue.assignee ? (
                        <>
                            <span className="truncate">{issue.assignee}</span>
                            <Avatar name={issue.assignee} size="sm" />
                        </>
                    ) : (
                        <span className="text-neutral-400">—</span>
                    )}
                </span>
            )}

            <ChevronRight
                className="hidden size-5 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600 sm:block"
                aria-hidden
            />
        </Link>
    );
}
