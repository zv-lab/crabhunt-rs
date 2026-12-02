import { Form, Link } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import ProjectFields from '../../components/ProjectFields';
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
        <AppLayout title={t('Edit :project', { project: project.key })} tabs={tabs}>
            <PageHeader
                title={t('Settings')}
                breadcrumbs={[
                    { label: t('Projects'), href: '/projects' },
                    { label: project.name, href: `/projects/${project.key}` },
                    { label: t('Settings') },
                ]}
            />

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                <Form
                    action={`/projects/${project.key}`}
                    method="put"
                    className={`${ui.card} flex max-w-2xl flex-col gap-6 p-6 lg:p-8`}
                >
                    {({ errors, processing }) => (
                        <>
                            <ProjectFields project={project} errors={errors} />
                            <button type="submit" disabled={processing} className={`${ui.primaryButton} self-start`}>
                                {t('Save')}
                            </button>
                        </>
                    )}
                </Form>

                <section className="flex max-w-2xl flex-col gap-3 rounded-2xl border border-red-200 bg-red-50/40 p-6 lg:p-8">
                    <h2 className="text-lg font-medium text-red-700">{t('Delete project')}</h2>
                    <p className="text-sm text-neutral-600">
                        {t('This deletes the project and everything in it. It cannot be undone.')}
                    </p>
                    <Link
                        href={`/projects/${project.key}`}
                        method="delete"
                        as="button"
                        onBefore={() => confirm(t('Delete :project for good?', { project: project.key }))}
                        className={`${ui.dangerButton} self-start`}
                    >
                        <Trash2 className="size-4" aria-hidden />
                        {t('Delete project')}
                    </Link>
                </section>
            </div>
        </AppLayout>
    );
}
