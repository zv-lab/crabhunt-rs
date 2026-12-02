import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import { ui } from '../lib/ui';
import { type Assignee, type Issue, categories, priorities, severities, statuses } from '../types/issue';
import TextField from './TextField';

interface Props {
    issue?: Issue;
    assignees: Assignee[];
    errors: Record<string, string>;
}

/** The fields shared by the report and edit forms. The status is only chosen when editing. */
export default function IssueFields({ issue, assignees, errors }: Props) {
    const t = useTrans();
    const labels = useLabels();

    const select = (name: string, label: string, value: string, options: { value: string; label: string }[]) => (
        <label className="flex flex-col gap-1.5">
            <span className={ui.label}>{label}</span>
            <select name={name} defaultValue={value} className={`${ui.select} h-11 w-full`}>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {errors[name] && <span className={ui.error}>{errors[name]}</span>}
        </label>
    );

    return (
        <>
            <TextField
                label={t('Title')}
                name="title"
                required
                autoFocus={!issue}
                defaultValue={issue?.title}
                placeholder={t('What went wrong?')}
                error={errors.title}
            />
            <label className="flex flex-col gap-1.5">
                <span className={ui.label}>{t('Description')}</span>
                <textarea
                    name="description"
                    rows={7}
                    defaultValue={issue?.description ?? ''}
                    placeholder={t('Steps to reproduce, what you expected, and what happened instead.')}
                    className={ui.textarea}
                />
                {errors.description && <span className={ui.error}>{errors.description}</span>}
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
                {select(
                    'category',
                    t('Category'),
                    issue?.category ?? 'bug',
                    categories.map((value) => ({ value, label: labels.category(value) })),
                )}
                {select(
                    'priority',
                    t('Priority'),
                    issue?.priority ?? 'normal',
                    priorities.map((value) => ({ value, label: labels.priority(value) })),
                )}
                {select(
                    'severity',
                    t('Severity'),
                    issue?.severity ?? 'minor',
                    severities.map((value) => ({ value, label: labels.severity(value) })),
                )}
                {select('assignee_id', t('Assignee'), String(issue?.assignee_id ?? ''), [
                    { value: '', label: t('Unassigned') },
                    ...assignees.map((assignee) => ({ value: String(assignee.id), label: assignee.name })),
                ])}
                {issue &&
                    select(
                        'status',
                        t('Status'),
                        issue.status,
                        statuses.map((value) => ({ value, label: labels.status(value) })),
                    )}
            </div>
        </>
    );
}
