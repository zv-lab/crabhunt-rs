import type { Status } from './issue';

export type Host = 'github' | 'gitlab' | 'gitea' | 'forgejo';

/** A project's source repository. */
export interface Repository {
    id: number;
    project_id: number;
    name: string;
    host: Host;
    /** The repository's page on its host. */
    url: string;
    /** Comma-separated branches whose commits are kept; `*` keeps every branch. */
    branches: string;
    last_push_at: string | null;
    imported_at: string | null;
    /** Why the last import stopped, until one succeeds. */
    import_error: string | null;
}

/** A commit in a list. */
export interface CommitRow {
    id: number;
    sha: string;
    short_sha: string;
    /** The first line of the message. */
    summary: string;
    /** The account's name when the commit's email has one, else the name in the commit. */
    author: string;
    branch: string | null;
    committed_at: string;
    /** The commit's page on the host. */
    url: string | null;
    /** The commit's page here. */
    href: string;
    issues: { number: number; closes: boolean }[];
}

/** An issue a commit is linked to, on the commit's page. */
export interface LinkedIssue {
    /** The link's id, for unlinking. */
    link: number;
    number: number;
    title: string;
    status: Status;
    closes: boolean;
    manual: boolean;
    linked_by: string | null;
}

export interface CommitFile {
    id: number;
    path: string;
    change: 'added' | 'modified' | 'removed';
}

/** Where a repository sends its push webhooks. */
export interface Webhook {
    url: string;
    secret: string | null;
}
