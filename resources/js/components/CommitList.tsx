import { Link } from '@inertiajs/react';
import { GitBranch, GitCommitHorizontal } from 'lucide-react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import type { CommitRow } from '../types/source';

interface Props {
    projectKey: string;
    commits: CommitRow[];
    empty: string;
}

/** Commits, newest first, each with its author, branch and the issues it is linked to. */
export default function CommitList({ projectKey, commits, empty }: Props) {
    const t = useTrans();
    const { full, ago } = useDates();

    if (commits.length === 0) {
        return <p className="px-6 py-14 text-center text-sm text-neutral-500">{empty}</p>;
    }

    return (
        <ul className="divide-y divide-neutral-100">
            {commits.map((commit) => (
                <li key={commit.id} className="flex items-start gap-4 px-5 py-3.5 sm:px-6">
                    <GitCommitHorizontal className="mt-0.5 size-5 shrink-0 text-neutral-400" aria-hidden />
                    <div className="min-w-0 flex-1">
                        <Link
                            href={commit.href}
                            className="line-clamp-1 font-medium break-all text-neutral-900 hover:text-brand-700"
                        >
                            {commit.summary || t('(no message)')}
                        </Link>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-neutral-500">
                            <span className="text-neutral-700">{commit.author}</span>
                            <time dateTime={commit.committed_at} title={full(commit.committed_at)}>
                                {ago(commit.committed_at)}
                            </time>
                            {commit.branch && (
                                <span className="inline-flex items-center gap-1">
                                    <GitBranch className="size-3.5" aria-hidden />
                                    {commit.branch}
                                </span>
                            )}
                            {commit.issues.map((issue) => (
                                <Link
                                    key={issue.number}
                                    href={`/projects/${projectKey}/issues/${issue.number}`}
                                    title={issue.closes ? t('Fixes this issue') : undefined}
                                    className={`rounded-md px-1.5 py-0.5 font-mono text-xs ring-1 ${
                                        issue.closes
                                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                                            : 'bg-neutral-50 text-neutral-600 ring-neutral-200'
                                    } hover:ring-brand-300`}
                                >
                                    {projectKey}-{issue.number}
                                </Link>
                            ))}
                        </p>
                    </div>
                    <Link
                        href={commit.href}
                        title={commit.sha}
                        className="shrink-0 rounded-md bg-neutral-100 px-2 py-1 font-mono text-xs text-neutral-700 hover:bg-neutral-200"
                    >
                        {commit.short_sha}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
