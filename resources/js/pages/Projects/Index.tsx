import { Link } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import type { Project } from '../../types/project';

interface Props {
    projects: Project[];
}

export default function Index({ projects }: Props) {
    const t = useTrans();

    return (
        <AppLayout title={t('Projects')}>
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-semibold text-stone-900">{t('Projects')}</h1>
                <Link
                    href="/projects/create"
                    className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-500"
                >
                    {t('New project')}
                </Link>
            </div>

            {projects.length === 0 ? (
                <p className="mt-6 text-stone-600">{t('No projects yet.')}</p>
            ) : (
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {projects.map((project) => (
                        <li key={project.id}>
                            <Link
                                href={`/projects/${project.key}`}
                                className="flex h-full flex-col gap-2 rounded-xl bg-white p-5 shadow-sm ring-1 ring-stone-200 hover:ring-orange-300"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-xs font-semibold text-orange-600">
                                        {project.key}
                                    </span>
                                    <span className="text-xs text-stone-500">
                                        {project.visibility === 'public' ? t('Public') : t('Private')}
                                    </span>
                                </div>
                                <span className="font-semibold text-stone-900">{project.name}</span>
                                {project.description && (
                                    <span className="line-clamp-2 text-sm text-stone-600">{project.description}</span>
                                )}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </AppLayout>
    );
}
