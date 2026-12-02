import { Link } from '@inertiajs/react';
import { Globe, Lock } from 'lucide-react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import type { ProjectSummary } from '../types/project';
import { AvatarStack } from './Avatar';

export default function ProjectRow({ project }: { project: ProjectSummary }) {
    const t = useTrans();
    const labels = useLabels();
    const VisibilityIcon = project.visibility === 'public' ? Globe : Lock;

    return (
        <Link
            href={`/projects/${project.key}`}
            className="grid gap-4 rounded-xl border border-neutral-200 bg-white px-6 py-5 shadow-xs transition hover:border-brand-200 hover:shadow-md sm:grid-cols-[7rem_1fr_auto] sm:items-center"
        >
            <span className="font-mono text-lg font-medium text-neutral-900">{project.key}</span>

            <div className="min-w-0">
                <p className="font-medium text-neutral-900">{project.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded bg-neutral-100 px-2 py-0.5 text-neutral-600">
                        <VisibilityIcon className="size-3" aria-hidden />
                        {labels.visibility(project.visibility)}
                    </span>
                    {project.role && (
                        <span className="rounded bg-brand-50 px-2 py-0.5 text-brand-700">
                            {labels.role(project.role)}
                        </span>
                    )}
                </div>
                {project.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-neutral-600">{project.description}</p>
                )}
            </div>

            {project.members.length > 0 && (
                <div className="flex flex-col gap-1.5 sm:items-end">
                    <span className="text-xs text-neutral-500">{t('Members')}</span>
                    <AvatarStack names={project.members} />
                </div>
            )}
        </Link>
    );
}
