import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, BadgeCheck, CircleDot, Flag, FolderKanban, type LucideIcon, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import IssueRow from '../components/IssueRow';
import PageHeader from '../components/PageHeader';
import ProjectRow from '../components/ProjectRow';
import StatCard from '../components/StatCard';
import AppLayout from '../layouts/AppLayout';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { IssueSummary } from '../types/issue';
import type { ProjectSummary } from '../types/project';

interface Props {
    stats: { assigned: number; reported: number; toConfirm: number; projects: number };
    assigned: IssueSummary[];
    reported: IssueSummary[];
    projects: ProjectSummary[];
}

export default function Dashboard({ stats, assigned, reported, projects }: Props) {
    const { auth } = usePage().props;
    const t = useTrans();

    const summary =
        stats.toConfirm > 0
            ? t(':count fixes are waiting for you to confirm them.', { count: String(stats.toConfirm) })
            : stats.assigned > 0
              ? t(':count open issues are assigned to you.', { count: String(stats.assigned) })
              : t("You're all caught up.");

    return (
        <AppLayout title={t('Dashboard')}>
            <PageHeader
                title={t('Hello, :name', { name: auth.user?.name ?? '' })}
                actions={
                    <Link href="/projects/create" className={ui.primaryButton}>
                        <Plus className="size-4" aria-hidden />
                        {t('New project')}
                    </Link>
                }
            >
                <p className="text-[15px] text-neutral-600">{summary}</p>
            </PageHeader>

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                <section className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
                    <StatCard icon={CircleDot} value={stats.assigned} label={t('Assigned to you')} href="#assigned" />
                    <StatCard
                        icon={BadgeCheck}
                        value={stats.toConfirm}
                        label={t('Waiting for your check')}
                        href="#reported"
                        highlight={stats.toConfirm > 0}
                    />
                    <StatCard icon={Flag} value={stats.reported} label={t('Reported by you')} href="#reported" />
                    <StatCard icon={FolderKanban} value={stats.projects} label={t('Your projects')} href="/projects" />
                </section>

                {projects.length === 0 ? (
                    <div className={`${ui.card} flex flex-col items-center gap-4 px-6 py-16 text-center`}>
                        <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                            <FolderKanban className="size-7" strokeWidth={1.75} aria-hidden />
                        </span>
                        <div>
                            <h2 className="font-semibold text-neutral-950">{t('No projects yet')}</h2>
                            <p className="mt-1 text-neutral-600">
                                {t('Start by creating a project, then report issues in it.')}
                            </p>
                        </div>
                        <Link href="/projects/create" className={ui.primaryButton}>
                            <Plus className="size-4" aria-hidden />
                            {t('New project')}
                        </Link>
                    </div>
                ) : (
                    <div className="grid items-start gap-8 2xl:grid-cols-[minmax(0,1fr)_360px]">
                        <div className="flex min-w-0 flex-col gap-8">
                            <IssuePanel
                                id="assigned"
                                title={t('Assigned to you')}
                                hint={t('Open issues, most urgent first.')}
                                issues={assigned}
                                total={stats.assigned}
                                icon={CircleDot}
                                empty={t('Nothing is assigned to you right now.')}
                                mine
                            />
                            <IssuePanel
                                id="reported"
                                title={t('Reported by you')}
                                hint={t('Resolved ones wait for you to confirm the fix.')}
                                issues={reported}
                                total={stats.reported}
                                icon={Flag}
                                empty={t("Issues you report show up here until they're closed.")}
                            />
                        </div>

                        <Panel
                            title={t('Your projects')}
                            count={projects.length}
                            footer={
                                <Link
                                    href="/projects"
                                    className="group flex items-center justify-center gap-1.5 py-3 text-sm font-medium text-brand-700 transition hover:bg-neutral-50"
                                >
                                    {t('All projects')}
                                    <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
                                </Link>
                            }
                        >
                            <ul className="divide-y divide-neutral-100">
                                {projects.map((project) => (
                                    <li key={project.id}>
                                        <ProjectRow project={project} compact />
                                    </li>
                                ))}
                            </ul>
                        </Panel>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}

interface PanelProps {
    id?: string;
    title: string;
    hint?: string;
    count: number;
    aside?: string;
    footer?: ReactNode;
    children: ReactNode;
}

/** A titled card holding a list, with its count beside the title. */
function Panel({ id, title, hint, count, aside, footer, children }: PanelProps) {
    return (
        <section id={id} className={`${ui.card} scroll-mt-24 overflow-hidden`}>
            <header className="flex flex-wrap items-end justify-between gap-2 border-b border-neutral-100 px-5 py-4 sm:px-6">
                <div>
                    <h2 className="flex items-center gap-2 font-semibold text-neutral-950">
                        {title}
                        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600 tabular-nums">
                            {count}
                        </span>
                    </h2>
                    {hint && <p className="mt-0.5 text-sm text-neutral-500">{hint}</p>}
                </div>
                {aside && <p className="text-sm text-neutral-500">{aside}</p>}
            </header>
            {children}
            {footer && <div className="border-t border-neutral-100">{footer}</div>}
        </section>
    );
}

interface IssuePanelProps {
    id: string;
    title: string;
    hint: string;
    issues: IssueSummary[];
    total: number;
    icon: LucideIcon;
    empty: string;
    /** Every issue in the list is assigned to the viewer. */
    mine?: boolean;
}

function IssuePanel({ id, title, hint, issues, total, icon: Icon, empty, mine = false }: IssuePanelProps) {
    const t = useTrans();

    return (
        <Panel
            id={id}
            title={title}
            hint={hint}
            count={total}
            aside={
                total > issues.length
                    ? t('Showing :shown of :total', { shown: String(issues.length), total: String(total) })
                    : undefined
            }
        >
            {issues.length === 0 ? (
                <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
                    <span className="grid size-11 place-items-center rounded-full bg-neutral-50 text-neutral-400 ring-1 ring-neutral-200">
                        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                    </span>
                    <p className="text-sm text-neutral-500">{empty}</p>
                </div>
            ) : (
                <div className="divide-y divide-neutral-100">
                    {issues.map((issue) => (
                        <IssueRow key={issue.reference} issue={issue} flat hideAssignee={mine} />
                    ))}
                </div>
            )}
        </Panel>
    );
}
