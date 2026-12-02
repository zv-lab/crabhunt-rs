import { Link } from '@inertiajs/react';
import { FolderKanban, Globe, Lock, Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import ProjectRow from '../../components/ProjectRow';
import Select from '../../components/Select';
import StatCard from '../../components/StatCard';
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
        all: t('All projects'),
        mine: t('Joined'),
        public: t('Public'),
        private: t('Private'),
    };
    const term = search.trim().toLowerCase();
    const shown = projects
        .filter(scopes[scope])
        .filter((project) => `${project.key} ${project.name}`.toLowerCase().includes(term));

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
            />

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                <section className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
                    <StatCard icon={FolderKanban} value={projects.length} label={t('All projects')} />
                    <StatCard icon={Users} value={projects.filter(scopes.mine).length} label={t('Joined')} />
                    <StatCard icon={Globe} value={projects.filter(scopes.public).length} label={t('Public')} />
                    <StatCard icon={Lock} value={projects.filter(scopes.private).length} label={t('Private')} />
                </section>

                <div className="flex flex-wrap items-center gap-3">
                    <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 sm:max-w-xs">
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
                    <Select
                        size="compact"
                        label={t('Show')}
                        value={scope}
                        onChange={setScope}
                        options={(Object.keys(scopes) as Scope[]).map((value) => ({
                            value,
                            label: scopeLabels[value],
                        }))}
                        className="min-w-40"
                    />
                </div>

                {shown.length === 0 ? (
                    <p className="text-neutral-600">
                        {projects.length === 0 ? t('No projects yet.') : t('No projects match.')}
                    </p>
                ) : (
                    <div className="flex flex-col gap-4">
                        {shown.map((project) => (
                            <ProjectRow key={project.id} project={project} />
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
