import IssueForm from '../../components/IssueForm';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { type Person, PeopleProvider } from '../../lib/mentions';
import { WikiProvider } from '../../lib/wiki';
import { useProjectTabs } from '../../lib/projects';
import type { AttachmentFile } from '../../types/attachment';
import type { Assignee, Issue } from '../../types/issue';
import type { Project } from '../../types/project';
import type { PageLink } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    issue: Issue;
    assignees: Assignee[];
    /** Members who can be mentioned in the description. */
    people: Person[];
    /** The project's wiki pages, so `[[name]]` in the text links them. */
    pages: PageLink[];
    attachments: AttachmentFile[];
}

export default function Edit({ project, manages, issue, assignees, attachments, people, pages }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'issues');
    const reference = `${project.key}-${issue.number}`;
    const url = `/projects/${project.key}/issues/${issue.number}`;

    return (
        <AppLayout
            title={t('Edit :issue', { issue: reference })}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: reference, href: url },
                { label: t('Edit') },
            ]}
        >
            <PageHeader tabs={tabs} title={t('Edit issue')} eyebrow={<KeyBadge>{reference}</KeyBadge>} />
            <PeopleProvider value={people}>
                <WikiProvider value={{ project: project.key, pages }}>
                    <IssueForm
                        action={url}
                        method="put"
                        issue={issue}
                        assignees={assignees}
                        attachments={attachments}
                        submitLabel={t('Save changes')}
                        cancelHref={url}
                    />
                </WikiProvider>
            </PeopleProvider>
        </AppLayout>
    );
}
