import { Form, Link, usePage } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import { ui } from '../lib/ui';
import type { Activity, Category, Priority, Severity } from '../types/issue';
import AttachmentInput from './AttachmentInput';
import AttachmentList from './AttachmentList';
import Avatar from './Avatar';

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
    const { locale } = usePage().props;
    const [editing, setEditing] = useState<number | null>(null);
    // Remounting the comment form after a post clears the files it holds.
    const [posted, setPosted] = useState(0);

    const date = (value: string) =>
        new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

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

    const describe = (entry: Activity, name: string) => {
        switch (entry.type) {
            case 'status':
                return t(':name moved it from :from to :to', {
                    name,
                    from: labels.status(entry.from),
                    to: labels.status(entry.to),
                });
            case 'change':
                return entry.field === 'description'
                    ? t(':name edited the description', { name })
                    : t(':name changed :field from :old to :new', {
                          name,
                          field: fields[entry.field] ?? entry.field,
                          old: valueOf(entry.field, entry.old),
                          new: valueOf(entry.field, entry.new),
                      });
            default:
                return name;
        }
    };

    return (
        <div className="flex flex-col gap-8">
            <ol className="relative flex flex-col gap-6">
                <span aria-hidden className="absolute top-4 bottom-4 left-4 w-px bg-neutral-200" />

                <li className="relative flex gap-4">
                    <Avatar name={reporter} size="sm" className="ring-4 ring-white" />
                    <div className="pt-1">
                        <p className="text-sm text-neutral-800">{t(':name reported this issue', { name: reporter })}</p>
                        <time dateTime={reportedAt} className="text-xs text-neutral-500">
                            {date(reportedAt)}
                        </time>
                    </div>
                </li>

                {activity.map((entry) => {
                    const name = entry.user ?? t('A deleted user');

                    if (entry.type !== 'comment') {
                        return (
                            <li key={`${entry.type}-${entry.id}`} className="relative flex gap-4">
                                <Avatar name={name} size="sm" className="ring-4 ring-white" />
                                <div className="min-w-0 flex-1 pt-1">
                                    <p className="text-sm text-neutral-800">{describe(entry, name)}</p>
                                    <time dateTime={entry.created_at} className="text-xs text-neutral-500">
                                        {date(entry.created_at)}
                                    </time>
                                    {entry.type === 'status' && entry.note && (
                                        <p className="mt-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line text-neutral-700">
                                            {entry.note}
                                        </p>
                                    )}
                                </div>
                            </li>
                        );
                    }

                    const commentUrl = `${url}/comments/${entry.id}`;

                    return (
                        <li key={`comment-${entry.id}`} id={`comment-${entry.id}`} className="relative flex gap-4">
                            <Avatar name={name} size="sm" className="ring-4 ring-white" />
                            <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-neutral-200 bg-white">
                                <div className="flex items-center justify-between gap-3 border-b border-neutral-100 bg-neutral-50/70 px-4 py-2">
                                    <p className="truncate text-sm">
                                        <span className="font-medium text-neutral-900">{name}</span>{' '}
                                        <time dateTime={entry.created_at} className="text-neutral-500">
                                            {date(entry.created_at)}
                                        </time>
                                        {entry.edited && <span className="text-neutral-400"> · {t('edited')}</span>}
                                    </p>
                                    <div className="flex shrink-0 items-center gap-1">
                                        {entry.can_update && editing !== entry.id && (
                                            <button
                                                type="button"
                                                onClick={() => setEditing(entry.id)}
                                                aria-label={t('Edit comment')}
                                                title={t('Edit comment')}
                                                className="cursor-pointer rounded-md p-1.5 text-neutral-400 transition hover:bg-white hover:text-neutral-800"
                                            >
                                                <Pencil className="size-3.5" />
                                            </button>
                                        )}
                                        {entry.can_delete && (
                                            <Link
                                                href={commentUrl}
                                                method="delete"
                                                as="button"
                                                preserveScroll
                                                onBefore={() => confirm(t('Delete this comment?'))}
                                                aria-label={t('Delete comment')}
                                                title={t('Delete comment')}
                                                className="cursor-pointer rounded-md p-1.5 text-neutral-400 transition hover:bg-white hover:text-red-600"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Link>
                                        )}
                                    </div>
                                </div>

                                {editing === entry.id ? (
                                    <Form
                                        action={commentUrl}
                                        method="put"
                                        options={{ preserveScroll: true }}
                                        onSuccess={() => setEditing(null)}
                                        className="flex flex-col gap-3 p-4"
                                    >
                                        {({ errors, processing }) => (
                                            <>
                                                <textarea
                                                    name="body"
                                                    rows={4}
                                                    required
                                                    autoFocus
                                                    defaultValue={entry.body}
                                                    aria-label={t('Comment')}
                                                    className={ui.textarea}
                                                />
                                                {errors.body && <span className={ui.error}>{errors.body}</span>}
                                                <div className="flex gap-2">
                                                    <button
                                                        type="submit"
                                                        disabled={processing}
                                                        className={ui.primaryButton}
                                                    >
                                                        {t('Save')}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditing(null)}
                                                        className={ui.outlineButton}
                                                    >
                                                        {t('Cancel')}
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </Form>
                                ) : (
                                    <p className="px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-neutral-800">
                                        {entry.body}
                                    </p>
                                )}
                                {entry.attachments.length > 0 && (
                                    <div className="px-4 pb-4">
                                        <AttachmentList files={entry.attachments} />
                                    </div>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ol>

            {canComment && (
                <Form
                    key={posted}
                    action={`${url}/comments`}
                    method="post"
                    resetOnSuccess
                    onSuccess={() => setPosted((count) => count + 1)}
                    options={{ preserveScroll: true }}
                    className="flex flex-col gap-3"
                >
                    {({ errors, processing }) => (
                        <>
                            <textarea
                                name="body"
                                rows={3}
                                required
                                placeholder={t('Add a comment…')}
                                aria-label={t('Comment')}
                                className={ui.textarea}
                            />
                            {errors.body && <span className={ui.error}>{errors.body}</span>}
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                                <div className="min-w-0 flex-1">
                                    <AttachmentInput errors={errors} compact />
                                </div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className={`${ui.primaryButton} self-end sm:self-start`}
                                >
                                    {t('Comment')}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            )}
        </div>
    );
}
