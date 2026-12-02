import { Link, usePage } from '@inertiajs/react';
import { BadgeCheck, CircleDot, Flag, FolderKanban, type LucideIcon, Plus } from 'lucide-react';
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

    return (
        <AppLayout title={t('Dashboard')}>
            <PageHeader
                title={t('Hello, :name', { name: auth.user?.name ?? '' })}
                breadcrumbs={[{ label: t('Dashboard') }]}
                actions={
                    <Link href="/projects/create" className={ui.primaryButton}>
                        <Plus className="size-4" aria-hidden />
                        {t('New project')}
                    </Link>
                }
            />

            <div className="flex flex-col gap-10 px-4 py-8 sm:px-6 lg:px-10">
                <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard icon={CircleDot} value={stats.assigned} label={t('Assigned to you')} />
                    <StatCard icon={BadgeCheck} value={stats.toConfirm} label={t('Waiting for your check')} />
                    <StatCard icon={Flag} value={stats.reported} label={t('Reported by you')} />
                    <StatCard icon={FolderKanban} value={stats.projects} label={t('Your projects')} />
                </section>

                {projects.length > 0 && (
                    <>
                        <IssueList
                            title={t('Assigned to you')}
                            hint={t('Open issues, most urgent first.')}
                            issues={assigned}
                            total={stats.assigned}
                            icon={CircleDot}
                            empty={t('Nothing is assigned to you right now.')}
                        />
                        <IssueList
                            title={t('Reported by you')}
                            hint={t('Resolved ones wait for you to confirm the fix.')}
                            issues={reported}
                            total={stats.reported}
                            icon={Flag}
                            empty={t("Issues you report show up here until they're closed.")}
                        />
                    </>
                )}

                <section className="flex flex-col gap-5">
                    <SectionTitle title={t('Your projects')} />
                    {projects.length === 0 ? (
                        <div className={`${ui.card} flex flex-col items-center gap-4 px-6 py-14 text-center`}>
                            <FolderKanban className="size-10 text-neutral-300" aria-hidden />
                            <p className="text-neutral-600">
                                {t('Start by creating a project, then report issues in it.')}
                            </p>
                            <Link href="/projects/create" className={ui.primaryButton}>
                                <Plus className="size-4" aria-hidden />
                                {t('New project')}
                            </Link>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {projects.map((project) => (
                                <ProjectRow key={project.id} project={project} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}

function SectionTitle({ title, hint, aside }: { title: string; hint?: string; aside?: string }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
                <h2 className="text-xl font-semibold tracking-tight text-neutral-950">{title}</h2>
                {hint && <p className="mt-1 text-sm text-neutral-500">{hint}</p>}
            </div>
            {aside && <p className="text-sm text-neutral-500">{aside}</p>}
        </div>
    );
}

interface IssueListProps {
    title: string;
    hint: string;
    issues: IssueSummary[];
    total: number;
    icon: LucideIcon;
    empty: string;
}

function IssueList({ title, hint, issues, total, icon: Icon, empty }: IssueListProps) {
    const t = useTrans();

    return (
        <section className="flex flex-col gap-5">
            <SectionTitle
                title={title}
                hint={hint}
                aside={
                    total > issues.length
                        ? t('Showing :shown of :total', { shown: String(issues.length), total: String(total) })
                        : undefined
                }
            />
            {issues.length === 0 ? (
                <div className={`${ui.card} flex items-center gap-3 px-6 py-5 text-sm text-neutral-500`}>
                    <Icon className="size-5 text-neutral-300" aria-hidden />
                    {empty}
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {issues.map((issue) => (
                        <IssueRow key={issue.reference} issue={issue} />
                    ))}
                </div>
            )}
        </section>
    );
}
