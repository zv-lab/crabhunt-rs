import { Form } from '@inertiajs/react';
import { CircleAlert, DownloadCloud, History, Trash2 } from 'lucide-react';
import ConfirmAction from '../../components/ConfirmAction';
import FormBar, { SaveStatus } from '../../components/FormBar';
import PageHeader from '../../components/PageHeader';
import RepositoryFields from '../../components/RepositoryFields';
import SettingsSection from '../../components/SettingsSection';
import WebhookSetup from '../../components/WebhookSetup';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';
import type { Project } from '../../types/project';
import type { Repository, Webhook } from '../../types/source';

interface Props {
    project: Project;
    repository: Repository;
    webhook: Webhook;
    has_token: boolean;
}

export default function Edit({ project, repository, webhook, has_token }: Props) {
    const t = useTrans();
    const { full, ago } = useDates();
    const base = `/projects/${project.key}/repositories`;
    const path = `${base}/${repository.id}`;

    return (
        <AppLayout
            title={t('Edit :name', { name: repository.name })}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Code'), href: base },
                { label: repository.name, href: path },
                { label: t('Settings') },
            ]}
        >
            <PageHeader title={repository.name} />

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                <Form
                    action={path}
                    method="put"
                    setDefaultsOnSuccess
                    options={{ preserveScroll: true }}
                    className="flex flex-col gap-8"
                >
                    {({ errors, processing, isDirty, recentlySuccessful }) => (
                        <>
                            <SettingsSection
                                title={t('Repository')}
                                description={t('Where the repository lives and which of its branches are kept.')}
                            >
                                <RepositoryFields repository={repository} hasToken={has_token} errors={errors} />
                            </SettingsSection>
                            <FormBar
                                floating={isDirty}
                                status={<SaveStatus dirty={isDirty} saved={recentlySuccessful} />}
                            >
                                <button type="submit" disabled={processing || !isDirty} className={ui.primaryButton}>
                                    {t('Save changes')}
                                </button>
                            </FormBar>
                        </>
                    )}
                </Form>

                <WebhookSetup projectKey={project.key} repository={repository} webhook={webhook} />

                <SettingsSection
                    title={t('History')}
                    description={t(
                        'Read commits pushed before the webhook was added from the host. Old commits link to the issues they mention, but never move them.',
                    )}
                    footer={
                        <>
                            <Form
                                action={`${path}/imports`}
                                method="post"
                                options={{ preserveScroll: true }}
                                transform={(data) => ({ ...data, everything: true })}
                            >
                                {({ processing }) => (
                                    <button type="submit" disabled={processing} className={ui.outlineButton}>
                                        <History className="size-4" aria-hidden />
                                        {t('Import everything')}
                                    </button>
                                )}
                            </Form>
                            <Form action={`${path}/imports`} method="post" options={{ preserveScroll: true }}>
                                {({ processing }) => (
                                    <button type="submit" disabled={processing} className={ui.primaryButton}>
                                        <DownloadCloud className="size-4" aria-hidden />
                                        {t('Import the newest')}
                                    </button>
                                )}
                            </Form>
                        </>
                    }
                >
                    <p className="text-sm leading-relaxed text-neutral-600">
                        {t(
                            'The newest takes the last 100 commits of each branch. Everything reads up to 5,000 per branch, which can take a while.',
                        )}
                    </p>
                    {repository.import_error ? (
                        <p className="flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700 ring-1 ring-red-200">
                            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                            <span>
                                {t('The last import stopped:')} {t(repository.import_error)}
                            </span>
                        </p>
                    ) : (
                        <p className="text-sm text-neutral-500">
                            {repository.imported_at ? (
                                <>
                                    {t('Last imported')}{' '}
                                    <time dateTime={repository.imported_at} title={full(repository.imported_at)}>
                                        {ago(repository.imported_at)}
                                    </time>
                                </>
                            ) : (
                                t('Not imported yet')
                            )}
                        </p>
                    )}
                </SettingsSection>

                <SettingsSection
                    tone="danger"
                    title={t('Danger zone')}
                    description={t('Removing the repository deletes its commits here; issues lose the links to them.')}
                >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p className="font-medium text-neutral-900">{t('Remove repository')}</p>
                            <p className="text-sm text-neutral-500">
                                {t('The repository itself stays untouched on its host.')}
                            </p>
                        </div>
                        <ConfirmAction
                            href={path}
                            title={t('Remove :name?', { name: repository.name })}
                            message={t(
                                'Its commits and their links to issues are deleted here, and this cannot be undone.',
                            )}
                            confirmLabel={t('Remove repository')}
                            className={ui.dangerButton}
                        >
                            <Trash2 className="size-4" aria-hidden />
                            {t('Remove repository')}
                        </ConfirmAction>
                    </div>
                </SettingsSection>
            </div>
        </AppLayout>
    );
}
