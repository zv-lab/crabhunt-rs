import { useTrans } from '../lib/i18n';
import type { ProjectSummary } from '../types/project';
import { statusDots } from './IssueBadges';
import ProgressBar from './ProgressBar';

interface Props {
    project: ProjectSummary;
    className?: string;
    /** The bar's height. */
    barClassName?: string;
}

/** How many of a project's issues are done, as a bar of done against open with the share beside it. */
export default function ProjectProgress({ project, className = '', barClassName = 'h-1.5' }: Props) {
    const t = useTrans();
    const total = project.open_issues + project.done_issues;
    const percent = total > 0 ? Math.round((project.done_issues / total) * 100) : 0;

    return (
        <div className={`flex items-center gap-3 ${className}`}>
            <ProgressBar
                className={`flex-1 ${barClassName}`}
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
            <span className="shrink-0 text-xs font-medium text-neutral-600 tabular-nums">
                {total > 0 ? t(':percent% done', { percent: String(percent) }) : '–'}
            </span>
        </div>
    );
}
