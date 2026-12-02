import { Form, Link } from '@inertiajs/react';
import ProjectFields from '../../components/ProjectFields';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
}

export default function Edit({ project }: Props) {
    const t = useTrans();

    return (
        <AppLayout title={t('Edit :project', { project: project.key })}>
            <h1 className="text-2xl font-semibold text-stone-900">{t('Edit :project', { project: project.key })}</h1>
            <Form
                action={`/projects/${project.key}`}
                method="put"
                className="mt-6 flex max-w-xl flex-col gap-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-stone-200"
            >
                {({ errors, processing }) => (
                    <>
                        <ProjectFields project={project} errors={errors} />
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer self-start rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-500 disabled:opacity-60"
                        >
                            {t('Save')}
                        </button>
                    </>
                )}
            </Form>

            <section className="mt-8 flex max-w-xl flex-col gap-3 rounded-xl bg-white p-6 shadow-sm ring-1 ring-red-200">
                <h2 className="font-semibold text-red-700">{t('Delete project')}</h2>
                <p className="text-sm text-stone-600">
                    {t('This deletes the project and everything in it. It cannot be undone.')}
                </p>
                <Link
                    href={`/projects/${project.key}`}
                    method="delete"
                    as="button"
                    onBefore={() => confirm(t('Delete :project for good?', { project: project.key }))}
                    className="cursor-pointer self-start rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
                >
                    {t('Delete project')}
                </Link>
            </section>
        </AppLayout>
    );
}
