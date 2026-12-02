import type { Category, Priority, Severity, Status } from '../types/issue';
import type { Role, Visibility } from '../types/project';
import { useTrans } from './i18n';

export function useLabels() {
    const t = useTrans();

    const roles: Record<Role, string> = {
        viewer: t('Viewer'),
        reporter: t('Reporter'),
        developer: t('Developer'),
        manager: t('Manager'),
    };

    const visibilities: Record<Visibility, string> = {
        public: t('Public'),
        private: t('Private'),
    };

    const categories: Record<Category, string> = {
        bug: t('Bug'),
        feature: t('Feature'),
        improvement: t('Improvement'),
        task: t('Task'),
    };

    const priorities: Record<Priority, string> = {
        low: t('Low'),
        normal: t('Normal'),
        high: t('High'),
        urgent: t('Urgent'),
    };

    const severities: Record<Severity, string> = {
        trivial: t('Trivial'),
        minor: t('Minor'),
        major: t('Major'),
        critical: t('Critical'),
    };

    const statuses: Record<Status, string> = {
        new: t('New'),
        in_progress: t('In progress'),
        resolved: t('Resolved'),
        closed: t('Closed'),
    };

    return {
        role: (role: Role) => roles[role],
        visibility: (visibility: Visibility) => visibilities[visibility],
        category: (category: Category) => categories[category],
        priority: (priority: Priority) => priorities[priority],
        severity: (severity: Severity) => severities[severity],
        status: (status: Status) => statuses[status],
    };
}
