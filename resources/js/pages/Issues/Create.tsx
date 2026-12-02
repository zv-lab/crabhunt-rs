import { Form } from '@inertiajs/react';
import AttachmentInput from '../../components/AttachmentInput';
import IssueFields from '../../components/IssueFields';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { ui } from '../../lib/ui';
import type { Assignee } from '../../types/issue';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
    manages: boolean;
    assignees: Assignee[];
}

export default function Create({ project, manages, assignees }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'issues');

    return (
        <AppLayout title={t('New issue')} tabs={tabs}>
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
                            <div className="flex flex-col gap-2">
                                <span className={ui.label}>{t('Attachments')}</span>
                                <AttachmentInput errors={errors} />
                            </div>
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
