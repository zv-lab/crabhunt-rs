import IssueForm from '../../components/IssueForm';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { type Person, PeopleProvider } from '../../lib/mentions';
import { WikiProvider } from '../../lib/wiki';
import { useProjectTabs } from '../../lib/projects';
import type { Assignee } from '../../types/issue';
import type { Project } from '../../types/project';
import type { PageLink } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    assignees: Assignee[];
    /** Members who can be mentioned in the description. */
    people: Person[];
    /** The project's wiki pages, so `[[name]]` in the text links them. */
    pages: PageLink[];
}

export default function Create({ project, manages, assignees, people, pages }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'issues');

    return (
        <AppLayout
            title={t('New issue')}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('New issue') },
            ]}
        >
            <PageHeader tabs={tabs} title={t('New issue')} eyebrow={<KeyBadge>{project.key}</KeyBadge>}>
                <p className="text-[15px] text-neutral-600">
                    {t('Reporting to :project. Members are notified when it is assigned to them.', {
                        project: project.name,
                    })}
                </p>
            </PageHeader>
            <PeopleProvider value={people}>
                <WikiProvider value={{ project: project.key, pages }}>
                    <IssueForm
                        action={`/projects/${project.key}/issues`}
                        method="post"
                        assignees={assignees}
                        submitLabel={t('Report issue')}
                        cancelHref={`/projects/${project.key}`}
                    />
                </WikiProvider>
            </PeopleProvider>
        </AppLayout>
    );
}
