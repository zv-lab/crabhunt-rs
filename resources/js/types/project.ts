export type Visibility = 'public' | 'private';

export type Role = 'viewer' | 'reporter' | 'developer' | 'manager';

export const roles: Role[] = ['viewer', 'reporter', 'developer', 'manager'];

export interface Project {
    id: number;
    key: string;
    name: string;
    description: string | null;
    repository_url: string | null;
    visibility: Visibility;
}

/** A project in a list, with the viewer's role and its members' names. */
export interface ProjectSummary extends Project {
    role: Role | null;
    members: string[];
    /** Issues still new or in progress. */
    open_issues: number;
    /** Issues resolved or closed. */
    done_issues: number;
    /** When any issue of the project last changed; null before the first issue. */
    last_activity: string | null;
}

export interface Member {
    id: number;
    role: Role;
    name: string;
    email: string;
    joined_at: string;
    /** Issues assigned to the member that are still new or in progress. */
    open_issues: number;
}
