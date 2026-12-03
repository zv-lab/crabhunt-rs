import { usePage } from '@inertiajs/react';
import type { Tab } from '../components/PageHeader';
import type { Project } from '../types/project';
import { useTrans } from './i18n';

/** The tabs every project page shows under its title. */
export function useProjectTabs(
    project: Project,
    canManage: boolean,
    current: 'issues' | 'board' | 'wiki' | 'code' | 'members' | 'announcements' | 'settings',
): Tab[] {
    const t = useTrans();
    const { announcements, source_control } = usePage().props;
    const base = `/projects/${project.key}`;

    const tabs: Tab[] = [
        { label: t('Issues'), href: base, active: current === 'issues' },
        { label: t('Board'), href: `${base}/board`, active: current === 'board' },
        { label: t('Wiki'), href: `${base}/wiki`, active: current === 'wiki' },
        // Only while the Source Control plugin is on.
        ...(source_control ? [{ label: t('Code'), href: `${base}/repositories`, active: current === 'code' }] : []),
        { label: t('Members'), href: `${base}/members`, active: current === 'members' },
    ];

    // Managers write their project's announcements while the plugin lets them.
    if ((canManage && announcements?.writes) || current === 'announcements') {
        tabs.push({ label: t('Announcements'), href: `${base}/announcements`, active: current === 'announcements' });
    }
    if (canManage) {
        tabs.push({ label: t('Settings'), href: `${base}/edit`, active: current === 'settings' });
    }

    return tabs;
}
