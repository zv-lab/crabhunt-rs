import { Form } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import ConfirmAction from '../../components/ConfirmAction';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import FormBar, { SaveStatus } from '../../components/FormBar';
import ProjectSections from '../../components/ProjectFields';
import SettingsSection from '../../components/SettingsSection';
import SourceControlSettings, { type SourceControl } from '../../components/SourceControlSettings';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { ui } from '../../lib/ui';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
    source: SourceControl;
}

export default function Edit({ project, source }: Props) {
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
                    {({ errors, processing, isDirty, recentlySuccessful, reset }) => (
                        <>
                            <ProjectSections project={project} errors={errors} />

                            <FormBar
                                floating={isDirty}
                                status={<SaveStatus dirty={isDirty} saved={recentlySuccessful} />}
                            >
                                {isDirty && (
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => reset()}
                                        className={ui.outlineButton}
                                    >
                                        {t('Discard changes')}
                                    </button>
                                )}
                                <button type="submit" disabled={processing || !isDirty} className={ui.primaryButton}>
                                    {t('Save changes')}
                                </button>
                            </FormBar>
                        </>
                    )}
                </Form>

                <SourceControlSettings projectKey={project.key} source={source} />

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
                            confirmText={project.key}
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
