import { Link } from '@inertiajs/react';
import { FolderGit2, GitBranch, Plus, Settings } from 'lucide-react';
import CommitList from '../../components/CommitList';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { hostNames } from '../../lib/source';
import { ui } from '../../lib/ui';
import type { Project } from '../../types/project';
import type { CommitRow, Repository } from '../../types/source';

interface Props {
    project: Project;
    repositories: { repository: Repository; commits: number }[];
    commits: CommitRow[];
    manages: boolean;
}

export default function Index({ project, repositories, commits, manages }: Props) {
    const t = useTrans();
    const { full, ago } = useDates();
    const tabs = useProjectTabs(project, manages, 'code');
    const base = `/projects/${project.key}/repositories`;

    return (
        <AppLayout
            title={`${project.key} · ${t('Code')}`}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Code') },
            ]}
        >
            <PageHeader
                tabs={tabs}
                title={project.name}
                eyebrow={<KeyBadge>{project.key}</KeyBadge>}
                actions={
                    manages && (
                        <Link href={`${base}/create`} className={ui.primaryButton}>
                            <Plus className="size-4" aria-hidden />
                            {t('Add repository')}
                        </Link>
                    )
                }
            >
                <p className="max-w-3xl text-[15px] text-neutral-600">
                    {t('The repositories behind :key and their commits. Commits that mention an issue show on it.', {
                        key: project.key,
                    })}
                </p>
            </PageHeader>

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                {repositories.length === 0 ? (
                    <section className={`${ui.card} flex flex-col items-center gap-4 px-6 py-16 text-center`}>
                        <span className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                            <FolderGit2 className="size-5" strokeWidth={1.75} aria-hidden />
                        </span>
                        <div>
                            <p className="font-medium text-neutral-900">{t('No repositories yet')}</p>
                            <p className="mt-1 text-sm text-neutral-500">
                                {manages
                                    ? t('Add a GitHub, GitLab, Gitea or Forgejo repository to see its commits here.')
                                    : t('A manager of :key adds the project’s repositories.', { key: project.key })}
                            </p>
                        </div>
                        {manages && (
                            <Link href={`${base}/create`} className={ui.primaryButton}>
                                <Plus className="size-4" aria-hidden />
                                {t('Add repository')}
                            </Link>
                        )}
                    </section>
                ) : (
                    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {repositories.map(({ repository, commits: count }) => (
                            <article key={repository.id} className={`${ui.card} flex flex-col gap-3 p-5`}>
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <Link
                                            href={`${base}/${repository.id}`}
                                            className="font-semibold break-all text-neutral-950 hover:text-brand-700"
                                        >
                                            {repository.name}
                                        </Link>
                                        <a
                                            href={repository.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="block truncate text-[13px] text-neutral-500 hover:underline"
                                        >
                                            {hostNames[repository.host]} · {repository.url.replace(/^https?:\/\//, '')}
                                        </a>
                                    </div>
                                    {manages && (
                                        <Link
                                            href={`${base}/${repository.id}/edit`}
                                            aria-label={t('Settings for :name', { name: repository.name })}
                                            title={t('Settings')}
                                            className={ui.iconButton}
                                        >
                                            <Settings className="size-4" aria-hidden />
                                        </Link>
                                    )}
                                </div>
                                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-neutral-500">
                                    <span className="inline-flex items-center gap-1">
                                        <GitBranch className="size-3.5" aria-hidden />
                                        {repository.branches}
                                    </span>
                                    <span>
                                        {t(count === 1 ? '1 commit' : ':count commits', { count: String(count) })}
                                    </span>
                                    {repository.last_push_at ? (
                                        <span title={full(repository.last_push_at)}>
                                            {t('Pushed :time', { time: ago(repository.last_push_at) })}
                                        </span>
                                    ) : (
                                        <span>{t('No push received yet')}</span>
                                    )}
                                </p>
                            </article>
                        ))}
                    </section>
                )}

                {repositories.length > 0 && (
                    <section className={`${ui.card} overflow-hidden`}>
                        <h2 className="border-b border-neutral-100 px-5 py-3.5 font-semibold text-neutral-900 sm:px-6">
                            {t('Latest commits')}
                        </h2>
                        <CommitList
                            projectKey={project.key}
                            commits={commits}
                            empty={t('No commits yet. They arrive with the next push, or import the history.')}
                        />
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
