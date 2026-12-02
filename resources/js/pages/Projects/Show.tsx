import { Link, router } from '@inertiajs/react';
import { Globe, Inbox, Lock, Plus, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AvatarStack } from '../../components/Avatar';
import FilterTabs from '../../components/FilterTabs';
import { statusDots } from '../../components/IssueBadges';
import IssueRow from '../../components/IssueRow';
import LinkedText, { LinkChip, linksIn, toLink } from '../../components/LinkedText';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useLabels } from '../../lib/labels';
import { useProjectTabs } from '../../lib/projects';
import { ui } from '../../lib/ui';
import { type IssueSummary, type Status, statuses } from '../../types/issue';
import type { Paginated } from '../../types/pagination';
import type { Project, Role } from '../../types/project';

interface Filters {
    status: Status | null;
    mine?: boolean;
    q?: string;
}

interface Props {
    project: Project;
    members: string[];
    issues: Paginated<IssueSummary>;
    stats: { total: number; mine: number; new: number; inProgress: number; resolved: number; closed: number };
    filters: Filters;
    role: Role | null;
    can: { update: boolean; report: boolean };
}

export default function Show({ project, members, issues, stats, filters, role, can }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const tabs = useProjectTabs(project, can.update, 'issues');
    const [search, setSearch] = useState(filters.q ?? '');
    const firstRender = useRef(true);

    const visit = (changes: Partial<Filters>) => {
        const next = { ...filters, ...changes };
        router.get(
            `/projects/${project.key}`,
            {
                status: next.status ?? undefined,
                mine: next.mine ? 'true' : undefined,
                q: next.q?.trim() || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    // Searching as the user types, once they pause, keeps the list in step without a submit button.
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => visit({ q: search }), 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const scope = filters.mine ? 'mine' : (filters.status ?? 'all');
    const counts: Record<Status, number> = {
        new: stats.new,
        in_progress: stats.inProgress,
        resolved: stats.resolved,
        closed: stats.closed,
    };
    const done = stats.resolved + stats.closed;
    const percent = stats.total > 0 ? Math.round((done / stats.total) * 100) : 0;
    const filtered = filters.status !== null || Boolean(filters.mine) || Boolean(filters.q);
    const repository = project.repository_url ? toLink(project.repository_url) : null;
    const links = (project.description ? linksIn(project.description) : []).filter(
        (link) => link.href !== repository?.href,
    );
    const VisibilityIcon = project.visibility === 'public' ? Globe : Lock;
    const pill =
        'inline-flex h-8 items-center gap-1.5 rounded-full border border-neutral-200 bg-white/80 px-3 text-[13px] text-neutral-600';

    return (
        <AppLayout
            title={`${project.key} · ${project.name}`}
            breadcrumbs={[{ label: t('Projects'), href: '/projects' }, { label: project.key }]}
        >
            <PageHeader
                tabs={tabs}
                title={project.name}
                eyebrow={
                    <span className="w-fit rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-medium text-neutral-700 ring-1 ring-neutral-200">
                        {project.key}
                    </span>
                }
                actions={
                    <>
                        {can.report && (
                            <Link href={`/projects/${project.key}/issues/create`} className={ui.primaryButton}>
                                <Plus className="size-4" aria-hidden />
                                {t('New issue')}
                            </Link>
                        )}
                    </>
                }
            >
                {project.description && (
                    <p className="max-w-3xl text-[15px] leading-relaxed whitespace-pre-line text-neutral-600">
                        <LinkedText text={project.description} />
                    </p>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Link
                        href={`/projects/${project.key}/members`}
                        aria-label={t(':count members', { count: String(members.length) })}
                        className="mr-1 rounded-full"
                    >
                        <AvatarStack names={members} />
                    </Link>
                    <span className={pill}>
                        <VisibilityIcon className="size-3.5" aria-hidden />
                        {labels.visibility(project.visibility)}
                    </span>
                    {role && (
                        <span className={pill}>
                            <ShieldCheck className="size-3.5" aria-hidden />
                            {t('Your role: :role', { role: labels.role(role) })}
                        </span>
                    )}
                    {repository && <LinkChip link={repository} repository />}
                    {links.map((link) => (
                        <LinkChip key={link.href} link={link} />
                    ))}
                </div>
            </PageHeader>

            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <section className={`${ui.card} overflow-hidden`}>
                    <div className="flex flex-col gap-2.5 border-b border-neutral-100 px-5 py-4 sm:px-6">
                        <div className="flex items-baseline justify-between gap-4 text-sm">
                            <h2 className="font-semibold text-neutral-950">{t('Progress')}</h2>
                            <p className="text-neutral-500">
                                {t(':done of :total done', { done: String(done), total: String(stats.total) })}
                                <span className="ml-2 font-semibold text-neutral-950 tabular-nums">{percent}%</span>
                            </p>
                        </div>
                        <div
                            role="img"
                            aria-label={t(':done of :total done', { done: String(done), total: String(stats.total) })}
                            className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-neutral-100"
                        >
                            {stats.total > 0 &&
                                (['closed', 'resolved', 'in_progress', 'new'] as Status[]).map(
                                    (status) =>
                                        counts[status] > 0 && (
                                            <span
                                                key={status}
                                                title={`${labels.status(status)}: ${counts[status]}`}
                                                className={statusDots[status]}
                                                style={{ width: `${(counts[status] / stats.total) * 100}%` }}
                                            />
                                        ),
                                )}
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
                        <FilterTabs
                            label={t('Filter issues')}
                            tabs={[
                                { value: 'all', label: t('All'), count: stats.total },
                                { value: 'mine', label: t('Assigned to me'), count: stats.mine },
                                ...statuses.map((status) => ({
                                    value: status,
                                    label: labels.status(status),
                                    count: counts[status],
                                    icon: <span aria-hidden className={`size-2 rounded-full ${statusDots[status]}`} />,
                                })),
                            ]}
                            value={scope}
                            onChange={(value) =>
                                visit({
                                    mine: value === 'mine',
                                    status: value === 'all' || value === 'mine' ? null : (value as Status),
                                })
                            }
                        />
                        <label className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 2xl:w-72">
                            <Search className="size-4 shrink-0 text-neutral-400" aria-hidden />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder={t('Search by title or :key-12', { key: project.key })}
                                aria-label={t('Search issues')}
                                className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
                            />
                        </label>
                    </div>

                    {issues.data.length === 0 ? (
                        <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
                            <span className="grid size-12 place-items-center rounded-full bg-neutral-50 text-neutral-400 ring-1 ring-neutral-200">
                                <Inbox className="size-5" strokeWidth={1.75} aria-hidden />
                            </span>
                            <p className="text-sm text-neutral-500">
                                {filtered ? t('No issues match these filters.') : t('No issues reported yet.')}
                            </p>
                            {!filtered && can.report && (
                                <Link href={`/projects/${project.key}/issues/create`} className={ui.primaryButton}>
                                    <Plus className="size-4" aria-hidden />
                                    {t('New issue')}
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-neutral-100">
                            {issues.data.map((issue) => (
                                <IssueRow key={issue.number} projectKey={project.key} issue={issue} flat />
                            ))}
                        </div>
                    )}

                    {issues.last_page > 1 && (
                        <div className="border-t border-neutral-100 px-5 py-4 sm:px-6">
                            <Pagination page={issues} />
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
