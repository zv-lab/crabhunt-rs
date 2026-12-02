import { Form } from '@inertiajs/react';
import PageHeader from '../../components/PageHeader';
import ProjectFields from '../../components/ProjectFields';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';

export default function Create() {
    const t = useTrans();

    return (
        <AppLayout title={t('New project')}>
            <PageHeader
                title={t('New project')}
                breadcrumbs={[{ label: t('Projects'), href: '/projects' }, { label: t('New project') }]}
            />
            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <Form
                    action="/projects"
                    method="post"
                    className={`${ui.card} flex max-w-2xl flex-col gap-6 p-6 lg:p-8`}
                >
                    {({ errors, processing }) => (
                        <>
                            <ProjectFields errors={errors} />
                            <button type="submit" disabled={processing} className={`${ui.primaryButton} self-start`}>
                                {t('Create project')}
                            </button>
                        </>
                    )}
                </Form>
            </div>
        </AppLayout>
    );
}
