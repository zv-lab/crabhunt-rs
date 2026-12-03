import AnnouncementForm from '../../components/AnnouncementForm';
import PageHeader from '../../components/PageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useAnnouncementTrail } from '../../lib/announcements';
import { useTrans } from '../../lib/i18n';
import type { ProjectChoice } from '../../types/announcement';

interface Props {
    projects: ProjectChoice[];
    everywhere: boolean;
    project_id: number | null;
}

export default function Create({ projects, everywhere, project_id }: Props) {
    const t = useTrans();
    const trail = useAnnouncementTrail(everywhere, projects, project_id);

    return (
        <AppLayout title={t('New announcement')} breadcrumbs={[...trail.breadcrumbs, { label: t('New') }]}>
            <PageHeader title={t('New announcement')} />
            <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-10">
                <AnnouncementForm
                    action="/announcements"
                    method="post"
                    projects={projects}
                    everywhere={everywhere}
                    projectId={project_id}
                    cancelHref={trail.back}
                />
            </div>
        </AppLayout>
    );
}
