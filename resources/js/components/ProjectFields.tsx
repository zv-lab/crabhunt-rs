import { Globe, Lock } from 'lucide-react';
import { useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import { genericGit, serviceFor } from '../lib/vcs';
import type { Project } from '../types/project';
import { ServiceIcon, toLink } from './LinkedText';
import TextField from './TextField';

interface Props {
    project?: Project;
    errors: Record<string, string>;
}

/** The fields shared by the create and edit forms. The key can only be chosen when creating. */
export default function ProjectFields({ project, errors }: Props) {
    const t = useTrans();
    const [repository, setRepository] = useState(project?.repository_url ?? '');
    const host = toLink(repository)?.host;
    const service = host ? (serviceFor(host) ?? genericGit) : null;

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
            <div className="flex flex-col gap-1.5">
                <label htmlFor="project-repository" className={ui.label}>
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
