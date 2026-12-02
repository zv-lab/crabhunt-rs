import { Form, Link } from '@inertiajs/react';
import { UserRound } from 'lucide-react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import { ui } from '../lib/ui';
import type { AttachmentFile } from '../types/attachment';
import { type Assignee, type Issue, categories, priorities, severities } from '../types/issue';
import AttachmentInput from './AttachmentInput';
import AttachmentList from './AttachmentList';
import Avatar from './Avatar';
import MarkdownEditor from './MarkdownEditor';
import { CategoryIcon, PriorityIcon, SeverityDot, StatusBadge } from './IssueBadges';
import Select, { type Option } from './Select';

/** Who an issue can go to, as select options: nobody first, then each developer and manager. */
export function useAssigneeOptions(assignees: Assignee[]): Option<string>[] {
    const t = useTrans();

    return [
        {
            value: '',
            label: t('Unassigned'),
            icon: (
                <span className="grid size-5 place-items-center rounded-full border border-dashed border-neutral-300 text-neutral-400">
                    <UserRound className="size-3" aria-hidden />
                </span>
            ),
        },
        ...assignees.map((assignee) => ({
            value: String(assignee.id),
            label: assignee.name,
            icon: <Avatar name={assignee.name} size="xs" />,
        })),
    ];
}

interface Props {
    action: string;
    method: 'post' | 'put';
    /** The issue being edited; none when reporting a new one. */
    issue?: Issue;
    assignees: Assignee[];
    /** Files already on the issue being edited. */
    attachments?: AttachmentFile[];
    submitLabel: string;
    cancelHref: string;
}

/**
 * Reporting and editing an issue: what happened on the left, how it's sorted on the right. The
 * status changes through the workflow on the issue page, not here.
 */
export default function IssueForm({
    action,
    method,
    issue,
    assignees,
    attachments = [],
    submitLabel,
    cancelHref,
}: Props) {
    const t = useTrans();
    const assigneeOptions = useAssigneeOptions(assignees);
    const labels = useLabels();

    const submitKey = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl';

    const details: { name: string; label: string; hint?: string; value: string; options: Option[] }[] = [
        {
            name: 'category',
            label: t('Category'),
            value: issue?.category ?? 'bug',
            options: categories.map((value) => ({
                value,
                label: labels.category(value),
                icon: <CategoryIcon category={value} />,
            })),
        },
        {
            name: 'priority',
            label: t('Priority'),
            hint: t('How soon it should be fixed.'),
            value: issue?.priority ?? 'normal',
            options: priorities.map((value) => ({
                value,
                label: labels.priority(value),
                icon: <PriorityIcon priority={value} />,
            })),
        },
        {
            name: 'severity',
            label: t('Severity'),
            hint: t('How badly it hurts the people who run into it.'),
            value: issue?.severity ?? 'minor',
            options: severities.map((value) => ({
                value,
                label: labels.severity(value),
                icon: <SeverityDot severity={value} />,
            })),
        },
        {
            name: 'assignee_id',
            label: t('Assignee'),
            value: String(issue?.assignee_id ?? ''),
            options: assigneeOptions,
        },
    ];

    return (
        <Form
            action={action}
            method={method}
            className="grid items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 lg:px-10"
        >
            {({ errors, processing }) => (
                <>
                    <div className={`${ui.card} flex min-w-0 flex-col`}>
                        <div className="flex flex-col gap-1.5 px-6 pt-6 lg:px-8 lg:pt-7">
                            <label htmlFor="issue-title" className={ui.label}>
                                {t('Title')}
                            </label>
                            {/* A text box that grows with long titles, but still submits on Enter like an input. */}
                            <textarea
                                id="issue-title"
                                name="title"
                                required
                                rows={1}
                                autoFocus={!issue}
                                defaultValue={issue?.title}
                                placeholder={t('What went wrong?')}
                                aria-invalid={Boolean(errors.title) || undefined}
                                onKeyDown={(event) => {
                                    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                                    event.preventDefault();
                                    event.currentTarget.form?.requestSubmit();
                                }}
                                onInput={(event) => {
                                    const box = event.currentTarget;
                                    if (box.value.includes('\n')) box.value = box.value.replace(/\s*\n+\s*/g, ' ');
                                }}
                                className={`${ui.input} h-auto min-h-12 resize-none py-2.5 text-[17px] leading-snug font-medium [field-sizing:content] placeholder:font-normal`}
                            />
                            {errors.title && <span className={ui.error}>{errors.title}</span>}
                        </div>

                        <div className="flex flex-col gap-1.5 px-6 pt-6 lg:px-8">
                            <label htmlFor="issue-description" className={ui.label}>
                                {t('Description')}
                            </label>
                            <div className={ui.composer}>
                                <MarkdownEditor
                                    id="issue-description"
                                    name="description"
                                    defaultValue={issue?.description ?? ''}
                                    placeholder={t('Steps to reproduce, what you expected, and what happened instead.')}
                                    invalid={Boolean(errors.description)}
                                    minHeight="min-h-56"
                                />
                            </div>
                            {errors.description ? (
                                <span className={ui.error}>{errors.description}</span>
                            ) : (
                                <span
                                    className={`${ui.hint} flex flex-wrap items-center justify-between gap-x-4 gap-y-1`}
                                >
                                    <span>{t('Markdown is supported, like on GitHub.')}</span>
                                    <span className="hidden items-center gap-1 sm:flex">
                                        <kbd className={ui.kbd}>{submitKey}</kbd>
                                        <kbd className={ui.kbd}>Enter</kbd>
                                        {t('to submit')}
                                    </span>
                                </span>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5 px-6 py-6 lg:px-8 lg:pb-8">
                            <span className={`${ui.label} flex items-center gap-2`}>
                                {t('Attachments')}
                                {attachments.length > 0 && (
                                    <span className="rounded-full bg-neutral-100 px-2 text-xs font-medium text-neutral-600 tabular-nums">
                                        {attachments.length}
                                    </span>
                                )}
                            </span>
                            {attachments.length > 0 && (
                                <div className="mb-2">
                                    <AttachmentList files={attachments} />
                                </div>
                            )}
                            <AttachmentInput errors={errors} />
                        </div>
                    </div>

                    <aside className={`${ui.card} lg:sticky lg:top-24`}>
                        <h2 className="px-5 pt-5 font-semibold text-neutral-950">{t('Details')}</h2>
                        {issue && (
                            <div className="mx-5 mt-4 flex flex-col gap-1.5 rounded-xl bg-neutral-50 px-4 py-3 ring-1 ring-neutral-200/70">
                                <span className="flex items-center justify-between gap-3 text-sm">
                                    <span className="font-medium text-neutral-700">{t('Status')}</span>
                                    <StatusBadge status={issue.status} />
                                </span>
                                <span className={ui.hint}>{t('Move it through the workflow on the issue page.')}</span>
                            </div>
                        )}
                        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-1">
                            {details.map(({ name, label, hint, value, options }) => (
                                <div key={name} className="flex flex-col gap-1.5">
                                    <label htmlFor={`issue-${name}`} className={ui.label}>
                                        {label}
                                    </label>
                                    <Select
                                        id={`issue-${name}`}
                                        name={name}
                                        defaultValue={value}
                                        options={options}
                                        invalid={Boolean(errors[name])}
                                    />
                                    {errors[name] ? (
                                        <span className={ui.error}>{errors[name]}</span>
                                    ) : (
                                        hint && <span className={ui.hint}>{hint}</span>
                                    )}
                                </div>
                            ))}
                        </div>
                        <div className="grid gap-2 rounded-b-2xl border-t border-neutral-100 bg-neutral-50/70 p-4 sm:grid-cols-2 lg:grid-cols-1">
                            <button type="submit" disabled={processing} className={ui.primaryButton}>
                                {submitLabel}
                            </button>
                            <Link href={cancelHref} className={`${ui.outlineButton} sm:order-first lg:order-none`}>
                                {t('Cancel')}
                            </Link>
                        </div>
                    </aside>
                </>
            )}
        </Form>
    );
}
