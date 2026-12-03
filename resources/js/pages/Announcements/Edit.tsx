import AnnouncementForm from '../../components/AnnouncementForm';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useAnnouncementTrail } from '../../lib/announcements';
import { useTrans } from '../../lib/i18n';
import type { AnnouncementInput, ProjectChoice } from '../../types/announcement';

interface Props {
    announcement: AnnouncementInput;
    projects: ProjectChoice[];
    everywhere: boolean;
}

export default function Edit({ announcement, projects, everywhere }: Props) {
    const t = useTrans();
    const trail = useAnnouncementTrail(everywhere, projects, announcement.project_id);

    return (
        <AppLayout
            title={t('Edit :title', { title: announcement.title })}
            breadcrumbs={[...trail.breadcrumbs, { label: announcement.title }]}
        >
            <PageHeader title={announcement.title} />
            <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-10">
                <AnnouncementForm
                    action={`/announcements/${announcement.id}`}
                    method="put"
                    announcement={announcement}
                    projects={projects}
                    everywhere={everywhere}
                    cancelHref={trail.back}
                />
            </div>
        </AppLayout>
    );
}
