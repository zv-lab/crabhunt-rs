import { Globe, Lock } from 'lucide-react';
import { useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import { genericGit } from '../lib/vcs';
import type { Project } from '../types/project';
import { ServiceIcon, repositoryService } from './LinkedText';
import SettingsSection from './SettingsSection';
import TextField from './TextField';

interface Props {
    project?: Project;
    errors: Record<string, string>;
    /** Hides the field's own label where a section heading already names it. */
    bare?: boolean;
}

/** A key from the project's name: the first letters of its words, or the start of a single word. */
function suggestKey(name: string) {
    const words = name.toUpperCase().match(/[A-Z0-9]+/g) ?? [];
    const key = words.length > 1 ? words.map((word) => word[0]).join('') : (words[0] ?? '').slice(0, 4);

    return key.slice(0, 10);
}

/** Key, name and description. The key is chosen when creating, suggested from the name, and only shown afterwards. */
export function GeneralFields({ project, errors }: Props) {
    const t = useTrans();
    const [key, setKey] = useState('');
    const [keyEdited, setKeyEdited] = useState(false);
    const example = key || 'CRAB';

    return (
        <>
            {project ? (
                <div className="flex flex-col gap-1.5">
                    <span className={ui.label}>{t('Key')}</span>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span className="rounded-lg bg-neutral-50 px-3 py-1.5 font-mono text-sm font-medium text-neutral-800 ring-1 ring-neutral-200">
                            {project.key}
                        </span>
                        <span className="text-[13px] text-neutral-500">
                            {t('Starts every issue reference, such as :key-12. It cannot be changed.', {
                                key: project.key,
                            })}
                        </span>
                    </div>
                </div>
            ) : null}
            <TextField
                label={t('Name')}
                name="name"
                required
                autoFocus={!project}
                defaultValue={project?.name}
                onChange={(event) => !project && !keyEdited && setKey(suggestKey(event.target.value))}
                error={errors.name}
            />
            {!project && (
                <div className="flex flex-col gap-1.5">
                    <TextField
                        label={t('Key')}
                        name="key"
                        required
                        minLength={2}
                        maxLength={10}
                        pattern="[A-Za-z0-9]+"
                        placeholder="CRAB"
                        value={key}
                        onChange={(event) => {
                            setKeyEdited(event.target.value !== '');
                            setKey(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                        }}
                        className="max-w-48 font-mono uppercase"
                        error={errors.key}
                    />
                    {!errors.key && (
                        <span className={ui.hint}>
                            {t('Issues are numbered :key-1, :key-2 and so on. It cannot be changed later.', {
                                key: example,
                            })}
                        </span>
                    )}
                </div>
            )}
            <label className="flex flex-col gap-1.5">
                <span className={ui.label}>{t('Description')}</span>
                <textarea
                    name="description"
                    rows={4}
                    defaultValue={project?.description ?? ''}
                    className={`${ui.textarea} min-h-28 [field-sizing:content]`}
                />
                {errors.description && <span className={ui.error}>{errors.description}</span>}
            </label>
        </>
    );
}

/** The repository address, marked with its code host's logo as it is typed. */
export function RepositoryField({ project, errors, bare }: Props) {
    const t = useTrans();
    const [repository, setRepository] = useState(project?.repository_url ?? '');
    const service = repositoryService(repository);

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor="project-repository" className={bare ? 'sr-only' : ui.label}>
                {t('Repository')} <span className="font-normal text-neutral-400">{t('(optional)')}</span>
            </label>
            <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 grid place-items-center">
                    <ServiceIcon
                        service={service ?? genericGit}
                        className={`size-[18px] ${service ? '' : 'opacity-30 grayscale'}`}
                    />
                </span>
                <input
                    id="project-repository"
                    type="url"
                    name="repository_url"
                    inputMode="url"
                    value={repository}
                    onChange={(event) => setRepository(event.target.value)}
                    placeholder="https://github.com/owner/repository"
                    aria-invalid={Boolean(errors.repository_url) || undefined}
                    aria-describedby="project-repository-hint"
                    className={`${ui.input} pl-11`}
                />
            </div>
            {errors.repository_url ? (
                <span className={ui.error}>{errors.repository_url}</span>
            ) : (
                <span id="project-repository-hint" className="text-[13px] text-neutral-500">
                    {t('GitHub, GitLab, Bitbucket, Codeberg, Gitea, Forgejo, SourceHut or any other Git host.')}
                </span>
            )}
        </div>
    );
}

/** Private or public, as two cards to pick from. */
export function VisibilityField({ project, errors, bare }: Props) {
    const t = useTrans();
    const visibilities = [
        { value: 'private', icon: Lock, label: t('Private'), hint: t('Only members can see this project.') },
        { value: 'public', icon: Globe, label: t('Public'), hint: t('Everyone who can log in can see this project.') },
    ] as const;

    return (
        <fieldset className="flex flex-col gap-2">
            <legend className={bare ? 'sr-only' : `${ui.label} mb-1.5`}>{t('Visibility')}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
                {visibilities.map(({ value, icon: Icon, label, hint }) => (
                    <label
                        key={value}
                        className="group flex cursor-pointer items-start gap-3 rounded-xl border border-neutral-200 p-4 transition hover:border-neutral-300 has-checked:border-brand-600 has-checked:bg-brand-50/60 has-checked:ring-1 has-checked:ring-brand-600 has-focus-visible:ring-4 has-focus-visible:ring-brand-100"
                    >
                        <input
                            type="radio"
                            name="visibility"
                            value={value}
                            defaultChecked={(project?.visibility ?? 'private') === value}
                            className="sr-only"
                        />
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-neutral-100 text-neutral-600 transition group-has-checked:bg-brand-600 group-has-checked:text-white">
                            <Icon className="size-[18px]" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium text-neutral-900">{label}</span>
                            <span className="block text-sm text-neutral-500">{hint}</span>
                        </span>
                        <span
                            aria-hidden
                            className="mt-0.5 size-4 shrink-0 rounded-full border border-neutral-300 bg-white transition group-has-checked:border-[5px] group-has-checked:border-brand-600"
                        />
                    </label>
                ))}
            </div>
            {errors.visibility && <span className={ui.error}>{errors.visibility}</span>}
        </fieldset>
    );
}

/** Every project field, grouped into the sections that the create and settings pages share. */
export default function ProjectSections({ project, errors }: Omit<Props, 'bare'>) {
    const t = useTrans();

    return (
        <>
            <SettingsSection
                title={t('General')}
                description={t('The name and description people see on the project and its issues.')}
            >
                <GeneralFields project={project} errors={errors} />
            </SettingsSection>

            <SettingsSection
                title={t('Repository')}
                description={t('Optional. Where the code lives, so people can go from an issue to the code.')}
            >
                <RepositoryField project={project} errors={errors} bare />
            </SettingsSection>

            <SettingsSection
                title={t('Visibility')}
                description={t('Members always see the project. Public lets everyone else in too.')}
            >
                <VisibilityField project={project} errors={errors} bare />
            </SettingsSection>
        </>
    );
}
