import { Link } from '@inertiajs/react';
import { CircleDot, Clock, Globe, Lock } from 'lucide-react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import type { ProjectSummary } from '../types/project';
import { AvatarStack } from './Avatar';
import { statusDots } from './IssueBadges';
import { ServiceIcon, repositoryService } from './LinkedText';
import ProgressBar from './ProgressBar';

/** A project in the projects grid: what it is, who is in it, how far along it is and when it last moved. */
export default function ProjectCard({ project }: { project: ProjectSummary }) {
    const t = useTrans();
    const labels = useLabels();
    const dates = useDates();
    const total = project.open_issues + project.done_issues;
    const percent = total > 0 ? Math.round((project.done_issues / total) * 100) : 0;
    const service = repositoryService(project.repository_url);
    const VisibilityIcon = project.visibility === 'public' ? Globe : Lock;

    return (
        <Link
            href={`/projects/${project.key}`}
            className="group flex flex-col rounded-2xl border border-neutral-200 bg-white shadow-xs transition hover:-translate-y-px hover:border-brand-200 hover:shadow-md hover:shadow-brand-900/5"
        >
            <div className="flex flex-1 flex-col gap-4 p-5">
                <div className="flex items-start gap-3.5">
                    <span className="grid h-11 min-w-14 shrink-0 place-items-center rounded-xl bg-neutral-100 px-2.5 font-mono text-sm font-medium tracking-wide text-neutral-800 transition group-hover:bg-brand-50 group-hover:text-brand-700">
                        {project.key}
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2">
                            <span className="truncate text-[15px] font-semibold text-neutral-950">{project.name}</span>
                            {service && (
                                <span title={service.name} className="flex shrink-0">
                                    <ServiceIcon service={service} className="size-4" />
                                </span>
                            )}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-1.5 py-0.5 text-neutral-600">
                                <VisibilityIcon className="size-3" aria-hidden />
                                {labels.visibility(project.visibility)}
                            </span>
                            {project.role && (
                                <span className="rounded-md bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">
                                    {labels.role(project.role)}
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                <p className="line-clamp-2 min-h-10 text-sm leading-5 text-neutral-500">
                    {project.description || <span className="text-neutral-400 italic">{t('No description.')}</span>}
                </p>

                <p className="mt-auto flex items-center gap-1.5 text-xs text-neutral-400">
                    <Clock className="size-3.5" aria-hidden />
                    {project.last_activity ? (
                        <span title={dates.full(project.last_activity)}>
                            {t('Active :when', { when: dates.ago(project.last_activity) })}
                        </span>
                    ) : (
                        t('No issues yet')
                    )}
                </p>
            </div>

            <div className="flex items-center gap-3 border-t border-neutral-100 px-5 py-3">
                <ProgressBar
                    className="h-1.5 flex-1"
                    label={t(':done of :total done', { done: String(project.done_issues), total: String(total) })}
                    segments={[
                        {
                            key: 'done',
                            value: project.done_issues,
                            className: statusDots.resolved,
                            title: t(':count done', { count: String(project.done_issues) }),
                        },
                        {
                            key: 'open',
                            value: project.open_issues,
                            className: statusDots.in_progress,
                            title: t(':count open', { count: String(project.open_issues) }),
                        },
                    ]}
                />
                <span className="text-xs font-medium text-neutral-600 tabular-nums">
                    {total > 0 ? t(':percent% done', { percent: String(percent) }) : '–'}
                </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-b-2xl border-t border-neutral-100 bg-neutral-50/60 px-5 py-3">
                <span
                    className={`inline-flex items-center gap-1.5 text-sm ${
                        project.open_issues > 0 ? 'font-medium text-neutral-800' : 'text-neutral-500'
                    }`}
                >
                    <CircleDot
                        className={`size-4 ${project.open_issues > 0 ? 'text-amber-500' : 'text-neutral-400'}`}
                        aria-hidden
                    />
                    {project.open_issues > 0
                        ? t(':count open issues', { count: String(project.open_issues) })
                        : t('No open issues')}
                </span>
                {project.members.length > 0 && <AvatarStack names={project.members} />}
            </div>
        </Link>
    );
}
