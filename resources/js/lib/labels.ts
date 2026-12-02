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

    return { role: (role: Role) => roles[role], visibility: (visibility: Visibility) => visibilities[visibility] };
}
