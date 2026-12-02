import { Form } from '@inertiajs/react';
import { CircleCheck, Trash2 } from 'lucide-react';
import ConfirmAction from '../../components/ConfirmAction';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import { GeneralFields, RepositoryField, VisibilityField } from '../../components/ProjectFields';
import SettingsSection from '../../components/SettingsSection';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { ui } from '../../lib/ui';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
}

export default function Edit({ project }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, true, 'settings');

    return (
        <AppLayout
            title={t('Edit :project', { project: project.key })}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Settings') },
            ]}
        >
            <PageHeader tabs={tabs} title={t('Settings')} eyebrow={<KeyBadge>{project.key}</KeyBadge>} />

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                <Form
                    action={`/projects/${project.key}`}
                    method="put"
                    setDefaultsOnSuccess
                    options={{ preserveScroll: true }}
                    className="flex flex-col gap-8"
                >
                    {({ errors, processing, isDirty, recentlySuccessful }) => (
                        <>
                            <SettingsSection
                                title={t('General')}
                                description={t('The name and description people see on the project and its issues.')}
                            >
                                <GeneralFields project={project} errors={errors} />
                            </SettingsSection>

                            <SettingsSection
                                title={t('Repository')}
                                description={t(
                                    'Optional. Where the code lives, so people can go from an issue to the code.',
                                )}
                            >
                                <RepositoryField project={project} errors={errors} bare />
                            </SettingsSection>

                            <SettingsSection
                                title={t('Visibility')}
                                description={t('Members always see the project. Public lets everyone else in too.')}
                            >
                                <VisibilityField project={project} errors={errors} bare />
                            </SettingsSection>

                            <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white/95 py-3 pr-3 pl-5 shadow-lg shadow-neutral-900/5 backdrop-blur lg:ml-[calc(17rem+2.5rem)]">
                                <p className="flex items-center gap-2 text-sm text-neutral-600" aria-live="polite">
                                    {isDirty ? (
                                        <>
                                            <span aria-hidden className="size-2 rounded-full bg-amber-500" />
                                            {t('You have unsaved changes.')}
                                        </>
                                    ) : recentlySuccessful ? (
                                        <>
                                            <CircleCheck className="size-4 text-emerald-600" aria-hidden />
                                            {t('Changes saved.')}
                                        </>
                                    ) : (
                                        t('No unsaved changes.')
                                    )}
                                </p>
                                <button type="submit" disabled={processing || !isDirty} className={ui.primaryButton}>
                                    {t('Save changes')}
                                </button>
                            </div>
                        </>
                    )}
                </Form>

                <SettingsSection
                    tone="danger"
                    title={t('Danger zone')}
                    description={t('Deleting removes the project with every issue, comment and file in it.')}
                >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="font-medium text-neutral-900">{t('Delete project')}</p>
                            <p className="text-sm text-neutral-500">{t('This cannot be undone.')}</p>
                        </div>
                        <ConfirmAction
                            href={`/projects/${project.key}`}
                            title={t('Delete :project?', { project: project.name })}
                            message={t(
                                'Every issue, comment and attachment in :key goes with it, and this cannot be undone.',
                                { key: project.key },
                            )}
                            confirmLabel={t('Delete project')}
                            className={ui.dangerButton}
                        >
                            <Trash2 className="size-4" aria-hidden />
                            {t('Delete project')}
                        </ConfirmAction>
                    </div>
                </SettingsSection>
            </div>
        </AppLayout>
    );
}
