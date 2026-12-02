import { Form, Link } from '@inertiajs/react';
import AttachmentInput from '../../components/AttachmentInput';
import IssueFields from '../../components/IssueFields';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import { ui } from '../../lib/ui';
import type { Assignee, Issue } from '../../types/issue';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
    manages: boolean;
    issue: Issue;
    assignees: Assignee[];
}

export default function Edit({ project, manages, issue, assignees }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'issues');
    const reference = `${project.key}-${issue.number}`;
    const url = `/projects/${project.key}/issues/${issue.number}`;

    return (
        <AppLayout title={t('Edit :issue', { issue: reference })} tabs={tabs}>
            <PageHeader
                title={t('Edit :issue', { issue: reference })}
                breadcrumbs={[
                    { label: t('Projects'), href: '/projects' },
                    { label: project.key, href: `/projects/${project.key}` },
                    { label: reference, href: url },
                    { label: t('Edit') },
                ]}
            />
            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <Form action={url} method="put" className={`${ui.card} flex max-w-3xl flex-col gap-6 p-6 lg:p-8`}>
                    {({ errors, processing }) => (
                        <>
                            <IssueFields issue={issue} assignees={assignees} errors={errors} />
                            <div className="flex flex-col gap-2">
                                <span className={ui.label}>{t('Attachments')}</span>
                                <AttachmentInput errors={errors} />
                            </div>
                            <div className="flex items-center gap-3">
                                <button type="submit" disabled={processing} className={ui.primaryButton}>
                                    {t('Save')}
                                </button>
                                <Link href={url} className={ui.outlineButton}>
                                    {t('Cancel')}
                                </Link>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </AppLayout>
    );
}
