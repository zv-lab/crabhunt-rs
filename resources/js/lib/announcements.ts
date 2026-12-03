import type { ProjectChoice } from '../types/announcement';
import { useTrans } from './i18n';

/**
 * Where an announcement's form sits: under Manage for administrators, who write them all, or
 * under the project for its managers.
 */
export function useAnnouncementTrail(everywhere: boolean, projects: ProjectChoice[], projectId: number | null) {
    const t = useTrans();
    const project = projects.find((project) => project.id === projectId) ?? projects[0];

    if (everywhere || !project) {
        return {
            back: '/manage/announcements',
            breadcrumbs: [
                { label: t('Manage'), href: '/manage' },
                { label: t('Announcements'), href: '/manage/announcements' },
            ],
        };
    }

    const back = `/projects/${project.key}/announcements`;

    return {
        back,
        breadcrumbs: [
            { label: t('Projects'), href: '/projects' },
            { label: project.key, href: `/projects/${project.key}` },
            { label: t('Announcements'), href: back },
        ],
    };
}
