import { Link, usePage } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import AttachmentList from '../../components/AttachmentList';
import Avatar from '../../components/Avatar';
import { PriorityLabel, StatusBadge } from '../../components/IssueBadges';
import IssueActivity from '../../components/IssueActivity';
import IssueWorkflow from '../../components/IssueWorkflow';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { useLabels } from '../../lib/labels';
import { ui } from '../../lib/ui';
import type { AttachmentFile } from '../../types/attachment';
import type { Activity, IssueDetail, Status } from '../../types/issue';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
    manages: boolean;
    issue: IssueDetail;
    moves: Status[];
    activity: Activity[];
    attachments: AttachmentFile[];
    can: { update: boolean; delete: boolean; comment: boolean };
}

export default function Show({ project, manages, issue, moves, activity, attachments, can }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'issues');
    const labels = useLabels();
    const { locale } = usePage().props;
    const url = `/projects/${project.key}/issues/${issue.number}`;

    const date = (value: string) =>
        new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

    const person = (name: string | null) =>
        name ? (
            <span className="flex items-center gap-2">
                <Avatar name={name} size="sm" />
                {name}
            </span>
        ) : (
            <span className="text-neutral-400">{t('Unassigned')}</span>
        );

    const details: [string, ReactNode][] = [
        [t('Priority'), <PriorityLabel priority={issue.priority} />],
        [t('Severity'), labels.severity(issue.severity)],
        [t('Category'), labels.category(issue.category)],
        [t('Assignee'), person(issue.assignee)],
        [t('Reporter'), person(issue.reporter)],
        [t('Created'), date(issue.created_at)],
        [t('Updated'), date(issue.updated_at)],
    ];

    return (
        <AppLayout title={`${issue.reference} · ${issue.title}`} tabs={tabs}>
            <PageHeader
                title={issue.title}
                breadcrumbs={[
                    { label: t('Projects'), href: '/projects' },
                    { label: project.key, href: `/projects/${project.key}` },
                    { label: issue.reference },
                ]}
                actions={
                    <>
                        {can.delete && (
                            <Link
                                href={url}
                                method="delete"
                                as="button"
                                onBefore={() => confirm(t('Delete :issue for good?', { issue: issue.reference }))}
                                aria-label={t('Delete issue')}
                                title={t('Delete issue')}
                                className={`${ui.iconButton} hover:border-red-200 hover:text-red-600`}
                            >
                                <Trash2 className="size-[18px]" strokeWidth={1.75} />
                            </Link>
                        )}
                        {can.update && (
                            <Link href={`${url}/edit`} className={ui.outlineButton}>
                                <Pencil className="size-4" aria-hidden />
                                {t('Edit')}
                            </Link>
                        )}
                    </>
                }
            >
                <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
                    <span className="font-mono text-[13px] font-medium text-neutral-500">{issue.reference}</span>
                    <StatusBadge status={issue.status} />
                </div>
            </PageHeader>

            <div className="grid gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-10">
                <div className="flex min-w-0 flex-col gap-8">
                    <section className={`${ui.card} p-6 lg:p-8`}>
                        <h2 className="text-[13px] font-semibold tracking-wider text-neutral-500 uppercase">
                            {t('Description')}
                        </h2>
                        {issue.description ? (
                            <p className="mt-4 leading-relaxed whitespace-pre-line text-neutral-800">
                                {issue.description}
                            </p>
                        ) : (
                            <p className="mt-4 text-neutral-400">{t('No description.')}</p>
                        )}
                        {attachments.length > 0 && (
                            <div className="mt-6 border-t border-neutral-100 pt-6">
                                <h3 className="mb-3 text-[13px] font-semibold tracking-wider text-neutral-500 uppercase">
                                    {t('Attachments')} · {attachments.length}
                                </h3>
                                <AttachmentList files={attachments} />
                            </div>
                        )}
                    </section>

                    <section className={`${ui.card} p-6 lg:p-8`}>
                        <h2 className="mb-6 text-[13px] font-semibold tracking-wider text-neutral-500 uppercase">
                            {t('Activity')}
                        </h2>
                        <IssueActivity
                            url={url}
                            reporter={issue.reporter}
                            reportedAt={issue.created_at}
                            activity={activity}
                            canComment={can.comment}
                        />
                    </section>
                </div>

                <aside className={`${ui.card} h-fit divide-y divide-neutral-100`}>
                    <IssueWorkflow url={url} status={issue.status} moves={moves} />
                    <dl className="divide-y divide-neutral-100 p-2">
                        {details.map(([term, value]) => (
                            <div key={term} className="flex min-h-12 items-center justify-between gap-4 px-4 py-2.5">
                                <dt className="text-sm text-neutral-500">{term}</dt>
                                <dd className="text-right text-sm font-medium text-neutral-900">{value}</dd>
                            </div>
                        ))}
                    </dl>
                </aside>
            </div>
        </AppLayout>
    );
}
