import { Link, router } from '@inertiajs/react';
import { CircleCheckBig, CircleDot, Globe, Inbox, Loader, Lock, Plus, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AvatarStack } from '../../components/Avatar';
import IssueRow from '../../components/IssueRow';
import LinkedText, { LinkChip, linksIn, toLink } from '../../components/LinkedText';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import Select from '../../components/Select';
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

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                <section className="flex flex-col gap-5">
                    <h2 className="text-xl font-semibold tracking-tight text-neutral-950">{t('Issue summary')}</h2>
                    <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
                        <StatCard icon={Inbox} value={stats.total} label={t('Total issues')} />
                        <StatCard icon={CircleDot} value={stats.new} label={t('New')} />
                        <StatCard icon={Loader} value={stats.inProgress} label={t('In progress')} />
                        <StatCard icon={CircleCheckBig} value={stats.done} label={t('Completed')} />
                    </div>
                </section>

                <section className="flex flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-xl font-semibold tracking-tight text-neutral-950">{t('Issues')}</h2>
                        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
                            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 sm:w-72 sm:flex-none">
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
                            <Select
                                size="compact"
                                align="end"
                                label={t('Show')}
                                value={scope}
                                onChange={(value) =>
                                    visit({
                                        mine: value === 'mine',
                                        status: value === 'all' || value === 'mine' ? null : (value as Status),
                                    })
                                }
                                options={[
                                    { value: 'all', label: t('All issues') },
                                    { value: 'mine', label: t('Assigned to me') },
                                    ...statuses.map((status) => ({ value: status, label: labels.status(status) })),
                                ]}
                                className="min-w-40"
                            />
                        </div>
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
