import type { Host } from '../types/source';

/** How each source host spells its own name. */
export const hostNames: Record<Host, string> = {
    github: 'GitHub',
    gitlab: 'GitLab',
    gitea: 'Gitea',
    forgejo: 'Forgejo',
};
