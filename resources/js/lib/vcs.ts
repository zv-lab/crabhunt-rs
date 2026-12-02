import {
    type SimpleIcon,
    siBitbucket,
    siCodeberg,
    siForgejo,
    siGit,
    siGitea,
    siGithub,
    siGitlab,
    siSourcehut,
} from 'simple-icons';

export interface Service {
    name: string;
    icon: SimpleIcon;
}

/** Hosts people keep code on, matched by the start or end of the host name so self-hosted ones count. */
const services: { test: (host: string) => boolean; service: Service }[] = [
    { test: (host) => host === 'github.com', service: { name: 'GitHub', icon: siGithub } },
    { test: (host) => /(^|\.)gitlab\./.test(host), service: { name: 'GitLab', icon: siGitlab } },
    { test: (host) => host === 'bitbucket.org', service: { name: 'Bitbucket', icon: siBitbucket } },
    { test: (host) => host === 'codeberg.org', service: { name: 'Codeberg', icon: siCodeberg } },
    { test: (host) => /(^|\.)gitea\./.test(host), service: { name: 'Gitea', icon: siGitea } },
    { test: (host) => /(^|\.)forgejo\./.test(host), service: { name: 'Forgejo', icon: siForgejo } },
    { test: (host) => host === 'sr.ht' || host.endsWith('.sr.ht'), service: { name: 'SourceHut', icon: siSourcehut } },
];

/** Any other host that holds a repository. */
export const genericGit: Service = { name: 'Git', icon: siGit };

export function serviceFor(host: string): Service | null {
    return services.find(({ test }) => test(host.replace(/^www\./, '')))?.service ?? null;
}

/** owner/repo for a repository, owner/repo#12 for its pull or merge requests and issues. */
export function shortName(host: string, path: string) {
    return serviceFor(host)
        ? path
              .replace(/^\/|\/$/g, '')
              .replace(/\.git$/, '')
              .replace(/\/(?:-\/)?(?:pull|pulls|merge_requests|issues)\/(\d+)$/, '#$1')
        : `${host}${path}`.replace(/\/$/, '');
}
