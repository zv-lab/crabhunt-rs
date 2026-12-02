import { Form } from '@inertiajs/react';
import IssueFields from '../../components/IssueFields';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';
import type { Assignee } from '../../types/issue';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
    assignees: Assignee[];
}

export default function Create({ project, assignees }: Props) {
    const t = useTrans();

    return (
        <AppLayout title={t('New issue')}>
            <PageHeader
                title={t('New issue')}
                breadcrumbs={[
                    { label: t('Projects'), href: '/projects' },
                    { label: project.key, href: `/projects/${project.key}` },
                    { label: t('New issue') },
                ]}
            />
            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <Form
                    action={`/projects/${project.key}/issues`}
                    method="post"
                    className={`${ui.card} flex max-w-3xl flex-col gap-6 p-6 lg:p-8`}
                >
                    {({ errors, processing }) => (
                        <>
                            <IssueFields assignees={assignees} errors={errors} />
                            <button type="submit" disabled={processing} className={`${ui.primaryButton} self-start`}>
                                {t('Report issue')}
                            </button>
                        </>
                    )}
                </Form>
            </div>
        </AppLayout>
    );
}
