import { Form, Link } from '@inertiajs/react';
import { ExternalLink, FileMinus, FilePen, FilePlus, GitBranch, Link2, Unlink } from 'lucide-react';
import ConfirmAction from '../../components/ConfirmAction';
import { StatusBadge } from '../../components/IssueBadges';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { hostNames } from '../../lib/source';
import { ui } from '../../lib/ui';
import type { Project } from '../../types/project';
import type { CommitFile, LinkedIssue, Repository } from '../../types/source';

interface Commit {
    sha: string;
    short_sha: string;
    message: string;
    author_name: string;
    /** The account whose email the commit was written with. */
    author: string | null;
    branch: string | null;
    committed_at: string;
    url: string | null;
}

interface Props {
    project: Project;
    repository: Repository;
    commit: Commit;
    files: CommitFile[];
    issues: LinkedIssue[];
    can_link: boolean;
    manages: boolean;
}

const changes = {
    added: { icon: FilePlus, style: 'text-emerald-600' },
    modified: { icon: FilePen, style: 'text-amber-600' },
    removed: { icon: FileMinus, style: 'text-red-600' },
} as const;

export default function Show({ project, repository, commit, files, issues, can_link, manages }: Props) {
    const t = useTrans();
    const { full } = useDates();
    const tabs = useProjectTabs(project, manages, 'code');
    const repositoryPath = `/projects/${project.key}/repositories/${repository.id}`;
    const path = `${repositoryPath}/commits/${commit.sha}`;
    const [summary, ...rest] = commit.message.split('\n');
    const body = rest.join('\n').trim();
    const changeLabels = { added: t('Added'), modified: t('Modified'), removed: t('Removed') };

    return (
        <AppLayout
            title={`${commit.short_sha} · ${repository.name}`}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Code'), href: `/projects/${project.key}/repositories` },
                { label: repository.name, href: repositoryPath },
                { label: commit.short_sha },
            ]}
        >
            <PageHeader
                tabs={tabs}
                title={summary || t('(no message)')}
                eyebrow={
                    <span className="flex items-center gap-2">
                        <KeyBadge>{project.key}</KeyBadge>
                        <code className="rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-xs text-neutral-700">
                            {commit.sha}
                        </code>
                    </span>
                }
                actions={
                    commit.url && (
                        <a href={commit.url} target="_blank" rel="noreferrer" className={ui.outlineButton}>
                            <ExternalLink className="size-4" aria-hidden />
                            {t('Open on :host', { host: hostNames[repository.host] })}
                        </a>
                    )
                }
            >
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] text-neutral-600">
                    <span>
                        <span className="font-medium text-neutral-900">{commit.author ?? commit.author_name}</span>{' '}
                        <time dateTime={commit.committed_at}>{full(commit.committed_at)}</time>
                    </span>
                    {commit.branch && (
                        <span className="inline-flex items-center gap-1">
                            <GitBranch className="size-4" aria-hidden />
                            {commit.branch}
                        </span>
                    )}
                </p>
            </PageHeader>

            <div className="grid gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:px-10">
                <div className="flex min-w-0 flex-col gap-6">
                    {body && (
                        <section className={`${ui.card} p-5 sm:p-6`}>
                            <pre className="font-sans text-[15px] leading-relaxed break-words whitespace-pre-wrap text-neutral-800">
                                {body}
                            </pre>
                        </section>
                    )}

                    <section className={`${ui.card} overflow-hidden`}>
                        <h2 className="border-b border-neutral-100 px-5 py-3.5 font-semibold text-neutral-900 sm:px-6">
                            {t('Files changed')}
                        </h2>
                        {files.length === 0 ? (
                            <p className="px-6 py-10 text-center text-sm text-neutral-500">
                                {t('The host didn’t say which files this commit changed.')}
                            </p>
                        ) : (
                            <ul className="divide-y divide-neutral-100">
                                {files.map((file) => {
                                    const { icon: Icon, style } = changes[file.change];
                                    return (
                                        <li key={file.id} className="flex items-center gap-3 px-5 py-2.5 sm:px-6">
                                            <Icon
                                                className={`size-4 shrink-0 ${style}`}
                                                aria-label={changeLabels[file.change]}
                                            />
                                            <code className="min-w-0 font-mono text-[13px] break-all text-neutral-800">
                                                {file.path}
                                            </code>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>
                </div>

                <aside className={`${ui.card} h-fit overflow-hidden`}>
                    <h2 className="border-b border-neutral-100 px-5 py-3.5 font-semibold text-neutral-900">
                        {t('Linked issues')}
                    </h2>
                    {issues.length === 0 ? (
                        <p className="px-5 py-6 text-sm text-neutral-500">{t('No issue is linked to this commit.')}</p>
                    ) : (
                        <ul className="divide-y divide-neutral-100">
                            {issues.map((issue) => (
                                <li key={issue.link} className="flex items-start gap-3 px-5 py-3">
                                    <div className="min-w-0 flex-1">
                                        <Link
                                            href={`/projects/${project.key}/issues/${issue.number}`}
                                            className="font-medium text-neutral-900 hover:text-brand-700"
                                        >
                                            <span className="font-mono text-xs text-neutral-500">
                                                {project.key}-{issue.number}
                                            </span>{' '}
                                            {issue.title}
                                        </Link>
                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
                                            <StatusBadge status={issue.status} />
                                            <span>
                                                {issue.manual
                                                    ? t('Linked by :name', {
                                                          name: issue.linked_by ?? t('A deleted user'),
                                                      })
                                                    : issue.closes
                                                      ? t('The message says it fixes this')
                                                      : t('The message mentions this')}
                                            </span>
                                        </div>
                                    </div>
                                    {can_link && (
                                        <ConfirmAction
                                            href={`${path}/issue-links/${issue.link}`}
                                            title={t('Unlink :key-:number?', {
                                                key: project.key,
                                                number: String(issue.number),
                                            })}
                                            message={t(
                                                'The commit no longer shows on the issue. The issue stays as it is.',
                                            )}
                                            confirmLabel={t('Unlink')}
                                            label={t('Unlink :key-:number', {
                                                key: project.key,
                                                number: String(issue.number),
                                            })}
                                            icon={Unlink}
                                            preserveScroll
                                            className={ui.iconButton}
                                        >
                                            <Unlink className="size-4" aria-hidden />
                                        </ConfirmAction>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}

                    {can_link && (
                        <Form
                            action={`${path}/issue-links`}
                            method="post"
                            resetOnSuccess
                            options={{ preserveScroll: true }}
                            className="flex flex-col gap-1.5 border-t border-neutral-100 bg-neutral-50/70 p-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex gap-2">
                                        <input
                                            name="issue"
                                            required
                                            maxLength={40}
                                            placeholder={`${project.key}-12`}
                                            aria-label={t('Issue to link')}
                                            aria-invalid={errors.issue ? true : undefined}
                                            className={`${ui.input} h-9 min-w-0 flex-1`}
                                        />
                                        <button type="submit" disabled={processing} className={ui.outlineButton}>
                                            <Link2 className="size-4" aria-hidden />
                                            {t('Link')}
                                        </button>
                                    </div>
                                    {errors.issue && <span className={ui.error}>{errors.issue}</span>}
                                </>
                            )}
                        </Form>
                    )}
                </aside>
            </div>
        </AppLayout>
    );
}
