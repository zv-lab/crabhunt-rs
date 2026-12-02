import { Link } from '@inertiajs/react';
import { FolderKanban, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import FilterTabs from '../../components/FilterTabs';
import PageHeader from '../../components/PageHeader';
import ProjectCard from '../../components/ProjectCard';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';
import type { ProjectSummary } from '../../types/project';

interface Props {
    projects: ProjectSummary[];
}

type Scope = 'all' | 'mine' | 'public' | 'private';

const scopes: Record<Scope, (project: ProjectSummary) => boolean> = {
    all: () => true,
    mine: (project) => project.role !== null,
    public: (project) => project.visibility === 'public',
    private: (project) => project.visibility === 'private',
};

export default function Index({ projects }: Props) {
    const t = useTrans();
    const [scope, setScope] = useState<Scope>('all');
    const [search, setSearch] = useState('');

    const scopeLabels: Record<Scope, string> = {
        all: t('All'),
        mine: t('Joined'),
        public: t('Public'),
        private: t('Private'),
    };
    const term = search.trim().toLowerCase();
    const shown = projects
        .filter(scopes[scope])
        .filter((project) => `${project.key} ${project.name}`.toLowerCase().includes(term));
    const open = projects.reduce((total, project) => total + project.open_issues, 0);

    return (
        <AppLayout title={t('Projects')}>
            <PageHeader
                title={t('Projects')}
                actions={
                    <Link href="/projects/create" className={ui.primaryButton}>
                        <Plus className="size-4" aria-hidden />
                        {t('New project')}
                    </Link>
                }
            >
                {projects.length > 0 && (
                    <p className="text-[15px] text-neutral-600">
                        {t(':projects projects with :issues open issues between them.', {
                            projects: String(projects.length),
                            issues: String(open),
                        })}
                    </p>
                )}
            </PageHeader>

            <div className="flex flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <FilterTabs
                        label={t('Filter projects')}
                        tabs={(Object.keys(scopes) as Scope[]).map((value) => ({
                            value,
                            label: scopeLabels[value],
                            count: projects.filter(scopes[value]).length,
                        }))}
                        value={scope}
                        onChange={setScope}
                    />
                    <label className="flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 sm:w-72">
                        <Search className="size-4 shrink-0 text-neutral-400" aria-hidden />
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={t('Search projects')}
                            aria-label={t('Search projects')}
                            className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
                        />
                    </label>
                </div>

                {shown.length === 0 ? (
                    <div className={`${ui.card} flex flex-col items-center gap-4 px-6 py-16 text-center`}>
                        <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                            <FolderKanban className="size-7" strokeWidth={1.75} aria-hidden />
                        </span>
                        <p className="text-neutral-600">
                            {projects.length === 0 ? t('No projects yet.') : t('No projects match.')}
                        </p>
                        {projects.length === 0 && (
                            <Link href="/projects/create" className={ui.primaryButton}>
                                <Plus className="size-4" aria-hidden />
                                {t('New project')}
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                        {shown.map((project) => (
                            <ProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
