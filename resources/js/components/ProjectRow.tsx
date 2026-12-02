import { Link } from '@inertiajs/react';
import { Globe, Lock } from 'lucide-react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import type { ProjectSummary } from '../types/project';
import { ServiceIcon, repositoryService } from './LinkedText';
import ProjectProgress from './ProjectProgress';

interface Props {
    project: ProjectSummary;
}

/** A short project row for side panels: key, name, visibility, the viewer's role, progress and what is still open. */
export default function ProjectRow({ project }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const VisibilityIcon = project.visibility === 'public' ? Globe : Lock;

    const service = repositoryService(project.repository_url);

    return (
        <Link
            href={`/projects/${project.key}`}
            className="group flex items-start gap-3 px-5 py-3.5 transition hover:bg-neutral-50/80"
        >
            <span className="grid h-9 min-w-12 shrink-0 place-items-center rounded-lg bg-neutral-100 px-2 font-mono text-xs font-medium text-neutral-700 transition group-hover:bg-brand-50 group-hover:text-brand-700">
                {project.key}
            </span>
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-neutral-950">{project.name}</span>
                    {service && <ServiceIcon service={service} className="size-3.5" />}
                </span>
                <span className="flex items-center gap-1 text-xs text-neutral-500">
                    <VisibilityIcon className="size-3" aria-hidden />
                    {labels.visibility(project.visibility)}
                    {project.role && <> · {labels.role(project.role)}</>}
                </span>
                <ProjectProgress project={project} className="mt-2" barClassName="h-1" />
            </span>
            <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
                    project.open_issues > 0 ? 'bg-brand-50 text-brand-700' : 'bg-neutral-100 text-neutral-500'
                }`}
            >
                {t(':count open', { count: String(project.open_issues) })}
            </span>
        </Link>
    );
}
