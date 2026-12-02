import { Link } from '@inertiajs/react';
import { FolderKanban, Plus } from 'lucide-react';
import { useState } from 'react';
import FilterTabs from '../../components/FilterTabs';
import PageHeader from '../../components/PageHeader';
import ProjectCard from '../../components/ProjectCard';
import SearchField from '../../components/SearchField';
import Select from '../../components/Select';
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

type Order = 'name' | 'activity' | 'open';

const orders: Record<Order, (a: ProjectSummary, b: ProjectSummary) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    // Projects without issues have no activity yet, so they go last.
    activity: (a, b) => (b.last_activity ?? '').localeCompare(a.last_activity ?? ''),
    open: (a, b) => b.open_issues - a.open_issues || a.name.localeCompare(b.name),
};

export default function Index({ projects }: Props) {
    const t = useTrans();
    const [scope, setScope] = useState<Scope>('all');
    const [search, setSearch] = useState('');
    const [order, setOrder] = useState<Order>('name');

    const scopeLabels: Record<Scope, string> = {
        all: t('All'),
        mine: t('Joined'),
        public: t('Public'),
        private: t('Private'),
    };
    const term = search.trim().toLowerCase();
    const shown = projects
        .filter(scopes[scope])
        .filter((project) => `${project.key} ${project.name}`.toLowerCase().includes(term))
        .sort(orders[order]);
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
                    <div className="flex gap-2">
                        <SearchField
                            value={search}
                            onChange={setSearch}
                            placeholder={t('Search projects')}
                            label={t('Search projects')}
                            className="min-w-0 flex-1 sm:w-64 sm:flex-none"
                        />
                        <Select
                            label={t('Sort projects')}
                            size="toolbar"
                            align="end"
                            value={order}
                            onChange={setOrder}
                            options={[
                                { value: 'name', label: t('Name') },
                                { value: 'activity', label: t('Recently active') },
                                { value: 'open', label: t('Most open issues') },
                            ]}
                            className="w-44 shrink-0"
                        />
                    </div>
                </div>

                {shown.length === 0 ? (
                    <div className={`${ui.card} flex flex-col items-center gap-4 px-6 py-16 text-center`}>
                        <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                            <FolderKanban className="size-7" strokeWidth={1.75} aria-hidden />
                        </span>
                        <p className="text-neutral-600">
                            {projects.length === 0 ? t('No projects yet.') : t('No projects match.')}
                        </p>
                        {projects.length === 0 ? (
                            <Link href="/projects/create" className={ui.primaryButton}>
                                <Plus className="size-4" aria-hidden />
                                {t('New project')}
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setScope('all');
                                }}
                                className={ui.outlineButton}
                            >
                                {t('Clear filters')}
                            </button>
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
