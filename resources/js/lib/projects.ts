import type { Tab } from '../layouts/AppLayout';
import type { Project } from '../types/project';
import { useTrans } from './i18n';

/** The tabs every project page shows in the top bar. */
export function useProjectTabs(
    project: Project,
    canManage: boolean,
    current: 'issues' | 'members' | 'settings',
): Tab[] {
    const t = useTrans();
    const base = `/projects/${project.key}`;

    const tabs: Tab[] = [
        { label: t('Issues'), href: base, active: current === 'issues' },
        { label: t('Members'), href: `${base}/members`, active: current === 'members' },
    ];

    if (canManage) {
        tabs.push({ label: t('Settings'), href: `${base}/edit`, active: current === 'settings' });
    }

    return tabs;
}
