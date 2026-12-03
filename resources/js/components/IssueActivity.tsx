import { Form, usePage } from '@inertiajs/react';
import { ArrowRightLeft, Blocks, Flag, GitCommitHorizontal, PenLine, Pencil, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import { useSentence } from '../lib/sentence';
import { ui } from '../lib/ui';
import type { Activity, Category, Priority, Severity } from '../types/issue';
import AttachmentInput from './AttachmentInput';
import AttachmentList from './AttachmentList';
import Avatar from './Avatar';
import ConfirmAction from './ConfirmAction';
import LinkedText from './LinkedText';
import Markdown from './Markdown';
import MarkdownEditor from './MarkdownEditor';

interface Props {
    url: string;
    reporter: string;
    reportedAt: string;
    activity: Activity[];
    canComment: boolean;
}

export default function IssueActivity({ url, reporter, reportedAt, activity, canComment }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const { full, ago } = useDates();
    const { auth } = usePage().props;
    const [editing, setEditing] = useState<number | null>(null);
    // Remounting the comment form after a post clears the files it holds.
    const [posted, setPosted] = useState(0);

    const fields: Record<string, string> = {
        title: t('the title'),
        category: t('the category'),
        priority: t('the priority'),
        severity: t('the severity'),
        assignee: t('the assignee'),
    };

    const valueOf = (field: string, value: string | null) => {
        if (value === null) {
            return field === 'assignee' ? t('nobody') : t('nothing');
        }
        switch (field) {
            case 'category':
                return labels.category(value as Category);
            case 'priority':
                return labels.priority(value as Priority);
            case 'severity':
                return labels.severity(value as Severity);
            default:
                return value;
        }
    };

    const sentence = useSentence();

    const describe = (entry: Extract<Activity, { type: 'status' | 'change' }>, name: string) => {
        if (entry.type === 'status') {
            return sentence(':name moved it from :from to :to', name, {
                from: labels.status(entry.from),
                to: labels.status(entry.to),
            });
        }

        return entry.field === 'description'
            ? sentence(':name edited the description', name)
            : sentence(':name changed :field from :old to :new', name, {
                  field: fields[entry.field] ?? entry.field,
                  old: valueOf(entry.field, entry.old),
                  new: valueOf(entry.field, entry.new),
              });
    };

    const when = (value: string) => (
        <time dateTime={value} title={full(value)} className="text-neutral-500">
            {ago(value)}
        </time>
    );

    const event = (key: string, icon: ReactNode, text: ReactNode, at: string, note?: string | null) => (
        <li key={key} className="relative flex gap-3">
            <span className="z-10 grid size-8 shrink-0 place-items-center rounded-full bg-white text-neutral-500 ring-1 ring-neutral-200">
                {icon}
            </span>
            <div className="min-w-0 flex-1 pt-1.5 text-sm text-neutral-600">
                <p>
                    {text} <span aria-hidden>·</span> {when(at)}
                </p>
                {note && (
                    <p className="mt-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 leading-relaxed whitespace-pre-line text-neutral-700">
                        <LinkedText text={note} />
                    </p>
                )}
            </div>
        </li>
    );

    const icon = 'size-4';
    const comments = activity.filter((entry) => entry.type === 'comment').length;

    return (
        <section className="flex flex-col gap-5">
            <h2 className="flex items-baseline gap-2.5 text-lg font-semibold tracking-tight text-neutral-950">
                {t('Activity')}
                {comments > 0 && (
                    <span className="text-sm font-normal tracking-normal text-neutral-500">
                        {t(comments === 1 ? '1 comment' : ':count comments', { count: String(comments) })}
                    </span>
                )}
            </h2>

            <ol className="relative flex flex-col gap-5">
                <span aria-hidden className="absolute top-4 bottom-4 left-4 w-px bg-neutral-200" />

                {event(
                    'reported',
                    <Flag className={icon} aria-hidden />,
                    sentence(':name reported this issue', reporter),
                    reportedAt,
                )}

                {activity.map((entry) => {
                    const name = (entry.type === 'comment' ? entry.plugin : null) ?? entry.user ?? t('A deleted user');

                    if (entry.type === 'commit') {
                        const sha = (
                            <code className="rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-[12px] text-neutral-700">
                                {entry.short_sha}
                            </code>
                        );

                        return event(
                            `commit-${entry.id}`,
                            <GitCommitHorizontal className={icon} aria-hidden />,
                            <>
                                {sentence(
                                    entry.closes
                                        ? ':name pushed a commit that fixes this issue'
                                        : ':name pushed a commit that mentions this issue',
                                    name,
                                )}{' '}
                                {entry.url ? (
                                    <a
                                        href={entry.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        title={entry.sha}
                                        className="hover:underline"
                                    >
                                        {sha}
                                    </a>
                                ) : (
                                    sha
                                )}
                                {entry.branch && <> {t('on :branch', { branch: entry.branch })}</>}
                            </>,
                            entry.created_at,
                            entry.message,
                        );
                    }

                    if (entry.type !== 'comment') {
                        return event(
                            `${entry.type}-${entry.id}`,
                            entry.type === 'status' ? (
                                <ArrowRightLeft className={icon} aria-hidden />
                            ) : (
                                <PenLine className={icon} aria-hidden />
                            ),
                            describe(entry, name),
                            entry.created_at,
                            entry.type === 'status' ? entry.note : null,
                        );
                    }

                    const commentUrl = `${url}/comments/${entry.id}`;

                    return (
                        <li key={`comment-${entry.id}`} id={`comment-${entry.id}`} className="relative flex gap-3">
                            {entry.plugin ? (
                                <span className="z-10 grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 ring-4 ring-white">
                                    <Blocks className="size-4" strokeWidth={1.75} aria-hidden />
                                </span>
                            ) : (
                                <Avatar name={name} size="sm" className="z-10 ring-4 ring-white" />
                            )}
                            {editing === entry.id ? (
                                <Form
                                    action={commentUrl}
                                    method="put"
                                    options={{ preserveScroll: true }}
                                    onSuccess={() => setEditing(null)}
                                    className={ui.composer}
                                >
                                    {({ errors, processing }) => (
                                        <>
                                            <MarkdownEditor
                                                name="body"
                                                required
                                                autoFocus
                                                defaultValue={entry.body}
                                                label={t('Comment')}
                                                invalid={Boolean(errors.body)}
                                            />
                                            {errors.body && <p className={`${ui.error} px-4`}>{errors.body}</p>}
                                            <div className="flex justify-end gap-2 px-2 pt-1 pb-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditing(null)}
                                                    className={`${ui.outlineButton} h-9`}
                                                >
                                                    {t('Cancel')}
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className={`${ui.primaryButton} h-9`}
                                                >
                                                    {t('Save')}
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </Form>
                            ) : (
                                <article className="group min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white shadow-xs">
                                    <header className="flex items-center gap-2 px-4 pt-3 text-sm">
                                        <p className="min-w-0 flex-1 truncate">
                                            <span className="font-medium text-neutral-950">{name}</span>{' '}
                                            {entry.plugin && (
                                                <span className="mr-1 rounded-md bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-brand-100">
                                                    {t('Plugin')}
                                                </span>
                                            )}
                                            {when(entry.created_at)}
                                            {entry.edited && <span className="text-neutral-400"> · {t('edited')}</span>}
                                        </p>
                                        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                                            {entry.can_update && (
                                                <button
                                                    type="button"
                                                    onClick={() => setEditing(entry.id)}
                                                    aria-label={t('Edit comment')}
                                                    title={t('Edit comment')}
                                                    className="cursor-pointer rounded-md p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-800"
                                                >
                                                    <Pencil className="size-3.5" aria-hidden />
                                                </button>
                                            )}
                                            {entry.can_delete && (
                                                <ConfirmAction
                                                    href={commentUrl}
                                                    preserveScroll
                                                    label={t('Delete comment')}
                                                    title={t('Delete this comment?')}
                                                    message={t('This cannot be undone.')}
                                                    confirmLabel={t('Delete comment')}
                                                    className="cursor-pointer rounded-md p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <Trash2 className="size-3.5" aria-hidden />
                                                </ConfirmAction>
                                            )}
                                        </div>
                                    </header>
                                    <Markdown text={entry.body} className="px-4 pt-1.5 pb-3.5" />
                                    {entry.attachments.length > 0 && (
                                        <div className="px-4 pb-4">
                                            <AttachmentList files={entry.attachments} />
                                        </div>
                                    )}
                                </article>
                            )}
                        </li>
                    );
                })}

                {canComment && auth.user && (
                    <li className="relative flex gap-3">
                        <Avatar name={auth.user.name} size="sm" className="z-10 ring-4 ring-white" />
                        <Form
                            key={posted}
                            action={`${url}/comments`}
                            method="post"
                            resetOnSuccess
                            onSuccess={() => setPosted((count) => count + 1)}
                            options={{ preserveScroll: true }}
                            className={ui.composer}
                        >
                            {({ errors, processing }) => (
                                <>
                                    <MarkdownEditor
                                        name="body"
                                        required
                                        placeholder={t('Add a comment…')}
                                        label={t('Comment')}
                                        invalid={Boolean(errors.body)}
                                    />
                                    {errors.body && <p className={`${ui.error} px-4`}>{errors.body}</p>}
                                    <AttachmentInput
                                        errors={errors}
                                        compact
                                        actions={
                                            <button
                                                type="submit"
                                                disabled={processing}
                                                className={`${ui.primaryButton} h-9`}
                                            >
                                                {t('Comment')}
                                            </button>
                                        }
                                    />
                                </>
                            )}
                        </Form>
                    </li>
                )}
            </ol>
        </section>
    );
}
