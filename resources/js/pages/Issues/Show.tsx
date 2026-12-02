import { Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import AttachmentList from '../../components/AttachmentList';
import ConfirmAction from '../../components/ConfirmAction';
import CopyButton from '../../components/CopyButton';
import Avatar from '../../components/Avatar';
import { CategoryIcon, PriorityIcon, SeverityDot, StatusBadge } from '../../components/IssueBadges';
import IssueActivity from '../../components/IssueActivity';
import { useAssigneeOptions } from '../../components/IssueForm';
import IssueWorkflow from '../../components/IssueWorkflow';
import KeyBadge from '../../components/KeyBadge';
import { LinkChip, linksIn } from '../../components/LinkedText';
import Markdown from '../../components/Markdown';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { useLabels } from '../../lib/labels';
import { type Person, PeopleProvider } from '../../lib/mentions';
import { WikiProvider } from '../../lib/wiki';
import { useSentence } from '../../lib/sentence';
import { ui } from '../../lib/ui';
import type { AttachmentFile } from '../../types/attachment';
import type { Activity, Assignee, IssueDetail, Neighbour, Status } from '../../types/issue';
import type { Project } from '../../types/project';
import type { PageLink } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    issue: IssueDetail;
    moves: Status[];
    /** Who the issue can go to; empty when the viewer may not reassign it. */
    assignees: Assignee[];
    neighbours: { previous: Neighbour | null; next: Neighbour | null };
    /** Members who can be mentioned in the description and comments. */
    people: Person[];
    /** The project's wiki pages, so `[[name]]` in the text links them. */
    pages: PageLink[];
    activity: Activity[];
    attachments: AttachmentFile[];
    can: { update: boolean; delete: boolean; comment: boolean };
}

export default function Show({
    project,
    manages,
    issue,
    moves,
    assignees,
    neighbours,
    people,
    pages,
    activity,
    attachments,
    can,
}: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'issues');
    const labels = useLabels();
    const url = `/projects/${project.key}/issues/${issue.number}`;
    const assigneeOptions = useAssigneeOptions(assignees);

    const { full, ago } = useDates();
    const sentence = useSentence();

    const when = (value: string) => (
        <time dateTime={value} title={full(value)}>
            {ago(value)}
        </time>
    );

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
        [
            t('Priority'),
            <span className="inline-flex items-center gap-1.5">
                <PriorityIcon priority={issue.priority} />
                {labels.priority(issue.priority)}
            </span>,
        ],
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
        [
            t('Assignee'),
            can.update ? (
                <Select
                    label={t('Assignee')}
                    size="small"
                    align="end"
                    value={String(issue.assignee_id ?? '')}
                    onChange={(value) =>
                        router.put(
                            `${url}/assignee`,
                            { assignee_id: value === '' ? null : Number(value) },
                            { preserveScroll: true },
                        )
                    }
                    options={assigneeOptions}
                    className="w-48"
                />
            ) : (
                person(issue.assignee)
            ),
        ],
        [t('Reporter'), person(issue.reporter)],
        [t('Created'), when(issue.created_at)],
        [t('Updated'), when(issue.updated_at)],
    ];

    return (
        <PeopleProvider value={people}>
            <WikiProvider value={{ project: project.key, pages }}>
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
                        eyebrow={
                            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-neutral-500">
                                <span className="inline-flex items-center gap-1">
                                    <KeyBadge>{issue.reference}</KeyBadge>
                                    <CopyButton text={`${window.location.origin}${url}`} label={t('Copy link')} />
                                </span>
                                <span>
                                    {sentence(':name reported this issue', issue.reporter)} · {when(issue.created_at)}
                                </span>
                            </p>
                        }
                        actions={
                            <>
                                <nav aria-label={t('Other issues')} className="flex">
                                    {[
                                        {
                                            neighbour: neighbours.previous,
                                            label: t('Previous issue'),
                                            Icon: ChevronLeft,
                                        },
                                        {
                                            neighbour: neighbours.next,
                                            label: t('Next issue'),
                                            Icon: ChevronRight,
                                        },
                                    ].map(({ neighbour, label, Icon }, index) => {
                                        const edge = index === 0 ? 'rounded-r-none' : '-ml-px rounded-l-none';
                                        return neighbour ? (
                                            <Link
                                                key={label}
                                                href={`/projects/${project.key}/issues/${neighbour.number}`}
                                                title={`${label}: ${project.key}-${neighbour.number} · ${neighbour.title}`}
                                                aria-label={label}
                                                className={`${ui.iconButton} ${edge}`}
                                            >
                                                <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                                            </Link>
                                        ) : (
                                            <span
                                                key={label}
                                                aria-hidden
                                                className={`${ui.iconButton} ${edge} cursor-default text-neutral-300 hover:border-neutral-200 hover:text-neutral-300`}
                                            >
                                                <Icon className="size-[18px]" strokeWidth={1.75} />
                                            </span>
                                        );
                                    })}
                                </nav>
                                {can.delete && (
                                    <ConfirmAction
                                        href={url}
                                        label={t('Delete issue')}
                                        title={t('Delete :issue?', { issue: issue.reference })}
                                        message={t(
                                            'Its comments and attachments go with it, and this cannot be undone.',
                                        )}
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

                    {/* On small screens the status sits right under the description, ahead of the conversation. */}
                    <div className="grid items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:px-10">
                        <section className={`${ui.card} min-w-0 overflow-hidden`}>
                            <h2 className="border-b border-neutral-100 px-6 py-4 font-semibold text-neutral-950 lg:px-8">
                                {t('Description')}
                            </h2>
                            <div className="px-6 py-5 lg:px-8 lg:py-6">
                                {issue.description ? (
                                    <Markdown text={issue.description} />
                                ) : (
                                    <p className="text-neutral-400 italic">{t('No description.')}</p>
                                )}
                            </div>
                            {attachments.length > 0 && (
                                <div className="border-t border-neutral-100 bg-neutral-50/60 px-6 py-5 lg:px-8">
                                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-neutral-950">
                                        {t('Attachments')}
                                        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-neutral-600 tabular-nums ring-1 ring-neutral-200">
                                            {attachments.length}
                                        </span>
                                    </h3>
                                    <AttachmentList files={attachments} />
                                </div>
                            )}
                        </section>

                        <aside className="flex flex-col gap-6 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
                            <div className={ui.card}>
                                <IssueWorkflow url={url} status={issue.status} moves={moves} />
                            </div>
                            <section className={ui.card}>
                                <h2 className="border-b border-neutral-100 px-5 py-4 font-semibold text-neutral-950">
                                    {t('Details')}
                                </h2>
                                <dl className="flex flex-col gap-1 p-2">
                                    {details.map(([term, value]) => (
                                        <div
                                            key={term}
                                            className="flex min-h-11 items-center justify-between gap-4 rounded-lg px-3 py-2"
                                        >
                                            <dt className="text-sm text-neutral-500">{term}</dt>
                                            <dd className="flex justify-end text-right text-sm font-medium text-neutral-900">
                                                {value}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            </section>
                        </aside>

                        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
                            <IssueActivity
                                url={url}
                                reporter={issue.reporter}
                                reportedAt={issue.created_at}
                                activity={activity}
                                canComment={can.comment}
                            />
                        </div>
                    </div>
                </AppLayout>
            </WikiProvider>
        </PeopleProvider>
    );
}
