import { useTrans } from '../lib/i18n';
import type { Project } from '../types/project';
import TextField from './TextField';

interface Props {
    project?: Project;
    errors: Record<string, string>;
}

/** The fields shared by the create and edit forms. The key can only be chosen when creating. */
export default function ProjectFields({ project, errors }: Props) {
    const t = useTrans();

    return (
        <>
            {!project && (
                <TextField
                    label={t('Key')}
                    name="key"
                    required
                    maxLength={10}
                    placeholder="CRAB"
                    className="uppercase"
                    error={errors.key}
                />
            )}
            <TextField label={t('Name')} name="name" required defaultValue={project?.name} error={errors.name} />
            <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-stone-700">{t('Description')}</span>
                <textarea
                    name="description"
                    rows={4}
                    defaultValue={project?.description ?? ''}
                    className="rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-xs outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                />
                {errors.description && <span className="text-red-600">{errors.description}</span>}
            </label>
            <fieldset className="flex flex-col gap-2 text-sm">
                <legend className="mb-1.5 font-medium text-stone-700">{t('Visibility')}</legend>
                {(['private', 'public'] as const).map((visibility) => (
                    <label key={visibility} className="flex items-start gap-2">
                        <input
                            type="radio"
                            name="visibility"
                            value={visibility}
                            defaultChecked={(project?.visibility ?? 'private') === visibility}
                            className="mt-1 accent-orange-600"
                        />
                        <span>
                            <span className="font-medium text-stone-900">
                                {visibility === 'private' ? t('Private') : t('Public')}
                            </span>
                            <span className="block text-stone-500">
                                {visibility === 'private'
                                    ? t('Only members can see this project.')
                                    : t('Everyone who can log in can see this project.')}
                            </span>
                        </span>
                    </label>
                ))}
                {errors.visibility && <span className="text-red-600">{errors.visibility}</span>}
            </fieldset>
        </>
    );
}
