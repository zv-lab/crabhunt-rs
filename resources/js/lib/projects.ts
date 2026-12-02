import type { Tab } from '../layouts/AppLayout';
import type { Project } from '../types/project';
import { useTrans } from './i18n';

/** The tabs every project page shows in the top bar. */
export function useProjectTabs(project: Project, canManage: boolean, current: 'overview' | 'settings'): Tab[] {
    const t = useTrans();

    const tabs: Tab[] = [{ label: t('Overview'), href: `/projects/${project.key}`, active: current === 'overview' }];

    if (canManage) {
        tabs.push({ label: t('Settings'), href: `/projects/${project.key}/edit`, active: current === 'settings' });
    }

    return tabs;
}
