import { Link } from '@inertiajs/react';
import { ChevronRight, Globe, Lock } from 'lucide-react';
import { genericGit, serviceFor } from '../lib/vcs';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import type { ProjectSummary } from '../types/project';
import { AvatarStack } from './Avatar';
import { ServiceIcon, toLink } from './LinkedText';

interface Props {
    project: ProjectSummary;
    /** A short row for side panels: key, name and role. */
    compact?: boolean;
}

export default function ProjectRow({ project, compact = false }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const VisibilityIcon = project.visibility === 'public' ? Globe : Lock;

    if (compact) {
        const host = project.repository_url ? toLink(project.repository_url)?.host : undefined;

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
                        {host && <ServiceIcon service={serviceFor(host) ?? genericGit} className="size-3.5" />}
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

    return (
        <Link
            href={`/projects/${project.key}`}
            className="group flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs transition hover:-translate-y-px hover:border-brand-200 hover:shadow-md hover:shadow-brand-900/5 sm:flex-nowrap sm:px-6"
        >
            <span className="flex h-11 min-w-16 shrink-0 items-center justify-center rounded-xl bg-neutral-100 px-3 font-mono text-sm font-medium tracking-wide text-neutral-800 transition group-hover:bg-brand-50 group-hover:text-brand-700">
                {project.key}
            </span>

            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[15px] font-semibold text-neutral-950">{project.name}</p>
                    <span className="inline-flex items-center gap-1 rounded-md bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600">
                        <VisibilityIcon className="size-3" aria-hidden />
                        {labels.visibility(project.visibility)}
                    </span>
                    {project.role && (
                        <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700">
                            {labels.role(project.role)}
                        </span>
                    )}
                </div>
                {project.description && (
                    <p className="mt-1 line-clamp-1 text-sm text-neutral-500">{project.description}</p>
                )}
            </div>

            {project.members.length > 0 && (
                <div className="flex items-center gap-3">
                    <span className="hidden text-xs text-neutral-400 md:inline">{t('Members')}</span>
                    <AvatarStack names={project.members} />
                </div>
            )}

            <ChevronRight
                className="hidden size-5 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600 sm:block"
                aria-hidden
            />
        </Link>
    );
}
