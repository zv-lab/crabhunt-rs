import { Link } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import AttachmentList from '../../components/AttachmentList';
import ConfirmAction from '../../components/ConfirmAction';
import Avatar from '../../components/Avatar';
import { CategoryIcon, PriorityLabel, SeverityDot, StatusBadge } from '../../components/IssueBadges';
import IssueActivity from '../../components/IssueActivity';
import IssueWorkflow from '../../components/IssueWorkflow';
import LinkedText, { LinkChip, linksIn } from '../../components/LinkedText';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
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
    const url = `/projects/${project.key}/issues/${issue.number}`;

    const { full: date } = useDates();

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
        [
            t('Severity'),
            <span className="inline-flex items-center gap-1">
                <SeverityDot severity={issue.severity} />
                {labels.severity(issue.severity)}
            </span>,
        ],
        [
            t('Category'),
            <span className="inline-flex items-center gap-2">
                <CategoryIcon category={issue.category} />
                {labels.category(issue.category)}
            </span>,
        ],
        [t('Assignee'), person(issue.assignee)],
        [t('Reporter'), person(issue.reporter)],
        [t('Created'), date(issue.created_at)],
        [t('Updated'), date(issue.updated_at)],
    ];

    return (
        <AppLayout
            title={`${issue.reference} · ${issue.title}`}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: issue.reference },
            ]}
        >
            <PageHeader
                tabs={tabs}
                title={issue.title}
                actions={
                    <>
                        {can.delete && (
                            <ConfirmAction
                                href={url}
                                label={t('Delete issue')}
                                title={t('Delete :issue?', { issue: issue.reference })}
                                message={t('Its comments and attachments go with it, and this cannot be undone.')}
                                confirmLabel={t('Delete issue')}
                                className={`${ui.iconButton} hover:border-red-200 hover:text-red-600`}
                            >
                                <Trash2 className="size-[18px]" strokeWidth={1.75} aria-hidden />
                            </ConfirmAction>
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
                <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={issue.status} />
                    {issue.description &&
                        linksIn(issue.description).map((link) => <LinkChip key={link.href} link={link} />)}
                </div>
            </PageHeader>

            <div className="grid gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-10">
                <div className="flex min-w-0 flex-col gap-8">
                    <section className={`${ui.card} p-6 lg:p-8`}>
                        <h2 className="text-lg font-semibold tracking-tight text-neutral-950">{t('Description')}</h2>
                        {issue.description ? (
                            <p className="mt-3 leading-relaxed break-words whitespace-pre-line text-neutral-800">
                                <LinkedText text={issue.description} />
                            </p>
                        ) : (
                            <p className="mt-4 text-neutral-400">{t('No description.')}</p>
                        )}
                        {attachments.length > 0 && (
                            <div className="mt-6 border-t border-neutral-100 pt-6">
                                <h3 className="mb-3 text-sm font-semibold text-neutral-950">
                                    {t('Attachments')} · {attachments.length}
                                </h3>
                                <AttachmentList files={attachments} />
                            </div>
                        )}
                    </section>

                    <IssueActivity
                        url={url}
                        reporter={issue.reporter}
                        reportedAt={issue.created_at}
                        activity={activity}
                        canComment={can.comment}
                    />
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
