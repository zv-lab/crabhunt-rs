import { Form, Link } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { AnnouncementInput, ProjectChoice, Tone } from '../types/announcement';
import type { Role } from '../types/project';
import { AnnouncementBar } from './AnnouncementBanner';
import DatetimeField from './DatetimeField';
import MarkdownEditor from './MarkdownEditor';
import Select from './Select';
import SettingRow from './SettingRow';
import Switch from './Switch';
import TextField from './TextField';

interface Props {
    action: string;
    method: 'post' | 'put';
    /** The announcement being edited; a new one when left out. */
    announcement?: AnnouncementInput;
    projects: ProjectChoice[];
    /** Whether the writer may announce to every project, which only administrators do. */
    everywhere: boolean;
    /** The project a new announcement starts on. */
    projectId?: number | null;
    cancelHref: string;
}

interface Preview {
    title: string;
    message: string;
    tone: Tone;
    ends_at: string | null;
}

/** Writes an announcement, with the banner it makes redrawn as it changes. */
export default function AnnouncementForm({
    action,
    method,
    announcement,
    projects,
    everywhere,
    projectId,
    cancelHref,
}: Props) {
    const t = useTrans();
    const fields = useRef<HTMLDivElement>(null);
    const [preview, setPreview] = useState<Preview>({
        title: announcement?.title ?? '',
        message: announcement?.message ?? '',
        tone: announcement?.tone ?? 'info',
        ends_at: announcement?.ends_at ?? null,
    });

    // Read after React redraws, so the hidden fields that carry dates and choices hold the new value.
    const track = () =>
        requestAnimationFrame(() => {
            const form = fields.current?.closest('form');
            if (!form) return;
            const data = new FormData(form);
            const text = (key: string) => {
                const value = data.get(key);
                return typeof value === 'string' ? value : '';
            };
            setPreview({
                title: text('title'),
                message: text('message'),
                tone: (text('tone') || 'info') as Tone,
                ends_at: text('ends_at') || null,
            });
        });

    const start = announcement?.project_id ?? projectId ?? (everywhere ? null : projects[0]?.id);
    const projectOptions = [
        ...(everywhere ? [{ value: '', label: t('Every project') }] : []),
        ...projects.map((project) => ({ value: String(project.id), label: `${project.key} · ${project.name}` })),
    ];
    const audiences: { value: Role | ''; label: string }[] = [
        { value: '', label: t('Everyone who can see it') },
        { value: 'viewer', label: t('Members') },
        { value: 'reporter', label: t('Reporters and up') },
        { value: 'developer', label: t('Developers and up') },
        { value: 'manager', label: t('Managers') },
    ];
    const tones: { value: Tone; label: string }[] = [
        { value: 'info', label: t('Information') },
        { value: 'success', label: t('Good news') },
        { value: 'warning', label: t('Heads-up') },
        { value: 'danger', label: t('Urgent') },
    ];

    return (
        <Form action={action} method={method} onChange={track} className={`${ui.card} overflow-hidden`}>
            {({ errors, processing }) => (
                <>
                    <div className="flex flex-col gap-2 border-b border-neutral-100 bg-neutral-50/70 p-5 sm:p-6">
                        <p className={ui.label}>{t('Preview')}</p>
                        <div className="overflow-hidden rounded-xl ring-1 ring-neutral-200">
                            <AnnouncementBar
                                announcement={{
                                    ...preview,
                                    title: preview.title || t('Your title'),
                                    message: preview.message || t('Your message shows here.'),
                                }}
                            />
                        </div>
                    </div>

                    <div ref={fields} className="grid gap-5 p-5 sm:grid-cols-6 sm:p-6">
                        <div className="sm:col-span-6">
                            <TextField
                                label={t('Title')}
                                name="title"
                                required
                                maxLength={80}
                                defaultValue={announcement?.title}
                                placeholder={t('Planned maintenance')}
                                error={errors.title}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5 sm:col-span-6">
                            <span className={ui.label}>{t('Message')}</span>
                            <MarkdownEditor
                                name="message"
                                required
                                label={t('Message')}
                                defaultValue={announcement?.message}
                                invalid={Boolean(errors.message)}
                                minHeight="min-h-28"
                            />
                            {errors.message ? (
                                <span className={ui.error}>{errors.message}</span>
                            ) : (
                                <span className={ui.hint}>{t('Markdown works here, such as **bold** and links.')}</span>
                            )}
                        </div>

                        <Choice label={t('Project')} error={errors.project_id} className="sm:col-span-2">
                            <Select
                                name="project_id"
                                label={t('Project')}
                                defaultValue={start === null || start === undefined ? '' : String(start)}
                                options={projectOptions}
                                onChange={track}
                            />
                        </Choice>
                        <Choice label={t('Who sees it')} error={errors.audience} className="sm:col-span-2">
                            <Select
                                name="audience"
                                label={t('Who sees it')}
                                defaultValue={announcement?.audience ?? ''}
                                options={audiences}
                                onChange={track}
                            />
                        </Choice>
                        <Choice label={t('Tone')} error={errors.tone} className="sm:col-span-2">
                            <Select
                                name="tone"
                                label={t('Tone')}
                                defaultValue={announcement?.tone ?? 'info'}
                                options={tones}
                                onChange={track}
                            />
                        </Choice>

                        <div className="sm:col-span-3">
                            <DatetimeField
                                name="starts_at"
                                label={t('Show from')}
                                value={announcement?.starts_at ?? null}
                                help={t('Leave empty to show it straight away.')}
                                error={errors.starts_at}
                                onEdit={track}
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <DatetimeField
                                name="ends_at"
                                label={t('Show until')}
                                value={announcement?.ends_at ?? null}
                                help={t('Leave empty to keep it up until you delete it.')}
                                error={errors.ends_at}
                                onEdit={track}
                            />
                        </div>

                        <div className="sm:col-span-6">
                            <SettingRow
                                label={t('Let people close it')}
                                hint={t(
                                    'Someone who closes it doesn’t see it again. Leave it off for what everyone must read.',
                                )}
                            >
                                {(labelId) => (
                                    <Switch
                                        name="dismissible"
                                        value="true"
                                        defaultChecked={announcement?.dismissible ?? true}
                                        aria-labelledby={labelId}
                                    />
                                )}
                            </SettingRow>
                        </div>
                    </div>

                    <div className="flex justify-end gap-2.5 border-t border-neutral-100 bg-neutral-50/70 px-5 py-3.5 sm:px-6">
                        <Link href={cancelHref} className={ui.outlineButton}>
                            {t('Cancel')}
                        </Link>
                        <button type="submit" disabled={processing} className={ui.primaryButton}>
                            {t('Save announcement')}
                        </button>
                    </div>
                </>
            )}
        </Form>
    );
}

/** A labelled list box. */
function Choice({
    label,
    error,
    className,
    children,
}: {
    label: string;
    error?: string;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <div className={`flex flex-col gap-1.5 ${className ?? ''}`}>
            <span className={ui.label}>{label}</span>
            {children}
            {error && <span className={ui.error}>{error}</span>}
        </div>
    );
}
