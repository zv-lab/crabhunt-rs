import { Globe, Lock } from 'lucide-react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { Project } from '../types/project';
import TextField from './TextField';

interface Props {
    project?: Project;
    errors: Record<string, string>;
}

/** The fields shared by the create and edit forms. The key can only be chosen when creating. */
export default function ProjectFields({ project, errors }: Props) {
    const t = useTrans();

    const visibilities = [
        { value: 'private', icon: Lock, label: t('Private'), hint: t('Only members can see this project.') },
        { value: 'public', icon: Globe, label: t('Public'), hint: t('Everyone who can log in can see this project.') },
    ] as const;

    return (
        <>
            {!project && (
                <TextField
                    label={t('Key')}
                    name="key"
                    required
                    maxLength={10}
                    placeholder="CRAB"
                    className="font-mono uppercase"
                    error={errors.key}
                />
            )}
            <TextField label={t('Name')} name="name" required defaultValue={project?.name} error={errors.name} />
            <label className="flex flex-col gap-1.5">
                <span className={ui.label}>{t('Description')}</span>
                <textarea
                    name="description"
                    rows={4}
                    defaultValue={project?.description ?? ''}
                    className={ui.textarea}
                />
                {errors.description && <span className={ui.error}>{errors.description}</span>}
            </label>
            <fieldset className="flex flex-col gap-2">
                <legend className={`${ui.label} mb-1.5`}>{t('Visibility')}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                    {visibilities.map(({ value, icon: Icon, label, hint }) => (
                        <label
                            key={value}
                            className="flex cursor-pointer items-start gap-3 rounded-xl border border-neutral-200 p-4 has-checked:border-brand-600 has-checked:bg-brand-50"
                        >
                            <input
                                type="radio"
                                name="visibility"
                                value={value}
                                defaultChecked={(project?.visibility ?? 'private') === value}
                                className="sr-only"
                            />
                            <Icon className="mt-0.5 size-5 text-neutral-700" aria-hidden />
                            <span>
                                <span className="block text-sm font-medium text-neutral-900">{label}</span>
                                <span className="block text-sm text-neutral-500">{hint}</span>
                            </span>
                        </label>
                    ))}
                </div>
                {errors.visibility && <span className={ui.error}>{errors.visibility}</span>}
            </fieldset>
        </>
    );
}
