import type { Tab } from '../components/PageHeader';
import type { Project } from '../types/project';
import { useTrans } from './i18n';

/** The tabs every project page shows under its title. */
export function useProjectTabs(
    project: Project,
    canManage: boolean,
    current: 'issues' | 'board' | 'wiki' | 'members' | 'settings',
): Tab[] {
    const t = useTrans();
    const base = `/projects/${project.key}`;

    const tabs: Tab[] = [
        { label: t('Issues'), href: base, active: current === 'issues' },
        { label: t('Board'), href: `${base}/board`, active: current === 'board' },
        { label: t('Wiki'), href: `${base}/wiki`, active: current === 'wiki' },
        { label: t('Members'), href: `${base}/members`, active: current === 'members' },
    ];

    if (canManage) {
        tabs.push({ label: t('Settings'), href: `${base}/edit`, active: current === 'settings' });
    }

    return tabs;
}
