import { Link, router } from '@inertiajs/react';
import { CircleCheckBig, CircleDot, Inbox, Loader, Plus, Search, Settings } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AvatarStack } from '../../components/Avatar';
import IssueRow from '../../components/IssueRow';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import StatCard from '../../components/StatCard';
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
    stats: { total: number; new: number; inProgress: number; done: number };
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
    const filtered = filters.status !== null || Boolean(filters.mine) || Boolean(filters.q);

    return (
        <AppLayout title={`${project.key} · ${project.name}`} tabs={tabs}>
            <PageHeader
                title={project.name}
                breadcrumbs={[{ label: t('Projects'), href: '/projects' }, { label: project.key }]}
                actions={
                    <>
                        {can.update && (
                            <Link
                                href={`/projects/${project.key}/edit`}
                                aria-label={t('Settings')}
                                title={t('Settings')}
                                className={ui.iconButton}
                            >
                                <Settings className="size-5" strokeWidth={1.75} />
                            </Link>
                        )}
                        {can.report && (
                            <Link href={`/projects/${project.key}/issues/create`} className={ui.primaryButton}>
                                <Plus className="size-4" aria-hidden />
                                {t('New issue')}
                            </Link>
                        )}
                    </>
                }
            >
                <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
                    <AvatarStack names={members} />
                    <Link
                        href={`/projects/${project.key}/members`}
                        className="text-neutral-800 underline underline-offset-2 transition hover:text-brand-600"
                    >
                        {can.update ? t('Manage') : t('Members')}
                    </Link>
                    <span aria-hidden className="text-neutral-300">
                        ·
                    </span>
                    <span>{labels.visibility(project.visibility)}</span>
                    {role && (
                        <>
                            <span aria-hidden className="text-neutral-300">
                                ·
                            </span>
                            <span>{t('Your role: :role', { role: labels.role(role) })}</span>
                        </>
                    )}
                </div>
            </PageHeader>

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                {project.description && (
                    <p className="max-w-3xl leading-relaxed whitespace-pre-line text-neutral-600">
                        {project.description}
                    </p>
                )}

                <section className="flex flex-col gap-5">
                    <h2 className="text-xl font-semibold tracking-tight text-neutral-950">{t('Issue summary')}</h2>
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard icon={Inbox} value={stats.total} label={t('Total issues')} />
                        <StatCard icon={CircleDot} value={stats.new} label={t('New')} />
                        <StatCard icon={Loader} value={stats.inProgress} label={t('In progress')} />
                        <StatCard icon={CircleCheckBig} value={stats.done} label={t('Completed')} />
                    </div>
                </section>

                <section className="flex flex-col gap-5">
                    <div className="flex flex-wrap items-center gap-4">
                        <select
                            aria-label={t('Show')}
                            value={scope}
                            onChange={(event) => {
                                const value = event.target.value;
                                visit({
                                    mine: value === 'mine',
                                    status: value === 'all' || value === 'mine' ? null : (value as Status),
                                });
                            }}
                            className="cursor-pointer rounded-md border-r border-neutral-200 bg-transparent pr-4 text-lg font-semibold tracking-tight text-neutral-950 outline-none"
                        >
                            <option value="all">{t('All issues')}</option>
                            <option value="mine">{t('Assigned to me')}</option>
                            {statuses.map((status) => (
                                <option key={status} value={status}>
                                    {labels.status(status)}
                                </option>
                            ))}
                        </select>
                        <label className="flex h-10 w-full max-w-xs items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100">
                            <Search className="size-4 text-neutral-500" aria-hidden />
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
                        <div className={`${ui.card} flex flex-col items-center gap-4 px-6 py-14 text-center`}>
                            <Inbox className="size-10 text-neutral-300" aria-hidden />
                            <p className="text-neutral-600">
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
                        <>
                            <div className="flex flex-col gap-3">
                                {issues.data.map((issue) => (
                                    <IssueRow key={issue.number} projectKey={project.key} issue={issue} />
                                ))}
                            </div>
                            <Pagination page={issues} />
                        </>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
