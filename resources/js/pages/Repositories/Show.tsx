import { Link, router } from '@inertiajs/react';
import { ExternalLink, Search, Settings } from 'lucide-react';
import CommitList from '../../components/CommitList';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import Select from '../../components/Select';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { useSearchAsYouType } from '../../lib/search';
import { hostNames } from '../../lib/source';
import { ui } from '../../lib/ui';
import type { Paginated } from '../../types/pagination';
import type { Project } from '../../types/project';
import type { CommitRow, Repository } from '../../types/source';

interface Filters {
    q?: string;
    branch?: string;
}

interface Props {
    project: Project;
    repository: Repository;
    commits: Paginated<CommitRow>;
    branches: string[];
    total: number;
    filters: Filters;
    manages: boolean;
}

export default function Show({ project, repository, commits, branches, total, filters, manages }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'code');
    const path = `/projects/${project.key}/repositories/${repository.id}`;
    const visit = (changes: Filters) => {
        const next = { ...filters, ...changes };
        router.get(
            path,
            { q: next.q?.trim() || undefined, branch: next.branch || undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };
    const [search, setSearch] = useSearchAsYouType(filters.q ?? '', (q) => visit({ q }));
    const filtered = Boolean(filters.q) || Boolean(filters.branch);

    return (
        <AppLayout
            title={`${repository.name} · ${project.key}`}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Code'), href: `/projects/${project.key}/repositories` },
                { label: repository.name },
            ]}
        >
            <PageHeader
                tabs={tabs}
                title={repository.name}
                eyebrow={<KeyBadge>{project.key}</KeyBadge>}
                actions={
                    <>
                        <a href={repository.url} target="_blank" rel="noreferrer" className={ui.outlineButton}>
                            <ExternalLink className="size-4" aria-hidden />
                            {t('Open on :host', { host: hostNames[repository.host] })}
                        </a>
                        {manages && (
                            <Link href={`${path}/edit`} className={ui.outlineButton}>
                                <Settings className="size-4" aria-hidden />
                                {t('Settings')}
                            </Link>
                        )}
                    </>
                }
            >
                <p className="text-[15px] text-neutral-600">
                    {t(total === 1 ? '1 commit kept' : ':count commits kept', { count: String(total) })}
                </p>
            </PageHeader>

            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <section className={`${ui.card} overflow-hidden`}>
                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="w-full sm:w-56">
                            <Select
                                label={t('Branch')}
                                value={filters.branch ?? ''}
                                onChange={(branch) => visit({ branch })}
                                options={[
                                    { value: '', label: t('Every branch') },
                                    ...branches.map((branch) => ({ value: branch, label: branch })),
                                ]}
                            />
                        </div>
                        <label className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 sm:w-80">
                            <Search className="size-4 shrink-0 text-neutral-400" aria-hidden />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder={t('Search by message, author or hash')}
                                aria-label={t('Search commits')}
                                className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
                            />
                        </label>
                    </div>

                    <CommitList
                        projectKey={project.key}
                        commits={commits.data}
                        empty={
                            filtered
                                ? t('No commits match these filters.')
                                : t('No commits yet. They arrive with the next push, or import the history.')
                        }
                    />

                    {commits.last_page > 1 && (
                        <div className="border-t border-neutral-100 px-5 py-4 sm:px-6">
                            <Pagination page={commits} />
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
