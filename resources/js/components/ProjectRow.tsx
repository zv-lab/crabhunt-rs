import { Link } from '@inertiajs/react';
import { ChevronRight, Globe, Lock } from 'lucide-react';
import { useLabels } from '../lib/labels';
import type { ProjectSummary } from '../types/project';
import { ServiceIcon, repositoryService } from './LinkedText';

interface Props {
    project: ProjectSummary;
}

/** A short project row for side panels: key, name, visibility and the viewer's role. */
export default function ProjectRow({ project }: Props) {
    const labels = useLabels();
    const VisibilityIcon = project.visibility === 'public' ? Globe : Lock;

    const service = repositoryService(project.repository_url);

    return (
        <Link
            href={`/projects/${project.key}`}
            className="group flex items-center gap-3 px-5 py-3 transition hover:bg-neutral-50/80"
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
            </span>
            <ChevronRight
                className="size-4 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
                aria-hidden
            />
        </Link>
    );
}
