import AnnouncementList from '../../components/AnnouncementList';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useProjectTabs } from '../../lib/projects';
import type { AnnouncementRow } from '../../types/announcement';
import type { Project } from '../../types/project';

interface Props {
    project: Project;
    announcements: AnnouncementRow[];
    manages: boolean;
}

export default function Announcements({ project, announcements, manages }: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'announcements');

    return (
        <AppLayout
            title={`${project.key} · ${t('Announcements')}`}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Announcements') },
            ]}
        >
            <PageHeader tabs={tabs} title={project.name} eyebrow={<KeyBadge>{project.key}</KeyBadge>}>
                <p className="max-w-3xl text-[15px] text-neutral-600">
                    {t('Banners at the top of :key’s pages, shown to the roles you choose.', { key: project.key })}
                </p>
            </PageHeader>

            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <AnnouncementList
                    announcements={announcements}
                    showProject={false}
                    newHref={`/announcements/create?project=${project.key}`}
                />
            </div>
        </AppLayout>
    );
}
