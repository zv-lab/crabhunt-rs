import { Form } from '@inertiajs/react';
import PageHeader from '../../components/PageHeader';
import ProjectFields from '../../components/ProjectFields';
import SettingsSection from '../../components/SettingsSection';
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
            <PageHeader title={t('New project')} />
            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <Form action="/projects" method="post">
                    {({ errors, processing }) => (
                        <SettingsSection
                            title={t('Project details')}
                            description={t(
                                'The key starts every issue reference, such as CRAB-12, and cannot change later.',
                            )}
                            footer={
                                <button type="submit" disabled={processing} className={ui.primaryButton}>
                                    {t('Create project')}
                                </button>
                            }
                        >
                            <ProjectFields errors={errors} />
                        </SettingsSection>
                    )}
                </Form>
            </div>
        </AppLayout>
    );
}
