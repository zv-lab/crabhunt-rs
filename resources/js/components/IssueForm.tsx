import { Form, Link } from '@inertiajs/react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import { ui } from '../lib/ui';
import { type Assignee, type Issue, categories, priorities, severities } from '../types/issue';
import AttachmentInput from './AttachmentInput';
import Avatar from './Avatar';
import MarkdownEditor from './MarkdownEditor';
import { CategoryIcon, PriorityIcon, SeverityDot } from './IssueBadges';
import Select, { type Option } from './Select';

interface Props {
    action: string;
    method: 'post' | 'put';
    /** The issue being edited; none when reporting a new one. */
    issue?: Issue;
    assignees: Assignee[];
    submitLabel: string;
    cancelHref: string;
}

/**
 * Reporting and editing an issue: what happened on the left, how it's sorted on the right. The
 * status changes through the workflow on the issue page, not here.
 */
export default function IssueForm({ action, method, issue, assignees, submitLabel, cancelHref }: Props) {
    const t = useTrans();
    const labels = useLabels();

    const details: { name: string; label: string; value: string; options: Option[] }[] = [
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
            options: [
                { value: '', label: t('Unassigned') },
                ...assignees.map((assignee) => ({
                    value: String(assignee.id),
                    label: assignee.name,
                    icon: <Avatar name={assignee.name} size="xs" />,
                })),
            ],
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
                            <input
                                id="issue-title"
                                name="title"
                                required
                                autoFocus={!issue}
                                defaultValue={issue?.title}
                                placeholder={t('What went wrong?')}
                                aria-invalid={Boolean(errors.title) || undefined}
                                className={`${ui.input} h-12 text-[17px] font-medium placeholder:font-normal`}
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
                            {errors.description && <span className={ui.error}>{errors.description}</span>}
                        </div>

                        <div className="flex flex-col gap-1.5 px-6 py-6 lg:px-8 lg:pb-8">
                            <span className={ui.label}>{t('Attachments')}</span>
                            <AttachmentInput errors={errors} />
                        </div>
                    </div>

                    <aside className={`${ui.card} lg:sticky lg:top-24`}>
                        <h2 className="px-5 pt-5 font-semibold text-neutral-950">{t('Details')}</h2>
                        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-1">
                            {details.map(({ name, label, value, options }) => (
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
                                    {errors[name] && <span className={ui.error}>{errors[name]}</span>}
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
