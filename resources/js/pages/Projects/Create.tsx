import { Form, Link } from '@inertiajs/react';
import FormBar from '../../components/FormBar';
import PageHeader from '../../components/PageHeader';
import ProjectSections from '../../components/ProjectFields';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';

export default function Create() {
    const t = useTrans();

    return (
        <AppLayout
            title={t('New project')}
            breadcrumbs={[{ label: t('Projects'), href: '/projects' }, { label: t('New project') }]}
        >
            <PageHeader title={t('New project')}>
                <p className="text-[15px] text-neutral-600">
                    {t('You become its manager and can invite members once it is created.')}
                </p>
            </PageHeader>
            <Form action="/projects" method="post" className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                {({ errors, processing }) => (
                    <>
                        <ProjectSections errors={errors} />

                        <FormBar status={t('Everything except the key can be changed later.')}>
                            <Link href="/projects" className={ui.outlineButton}>
                                {t('Cancel')}
                            </Link>
                            <button type="submit" disabled={processing} className={ui.primaryButton}>
                                {t('Create project')}
                            </button>
                        </FormBar>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
