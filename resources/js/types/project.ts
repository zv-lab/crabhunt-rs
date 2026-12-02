export type Visibility = 'public' | 'private';

export type Role = 'viewer' | 'reporter' | 'developer' | 'manager';

export const roles: Role[] = ['viewer', 'reporter', 'developer', 'manager'];

export interface Project {
    id: number;
    key: string;
    name: string;
    description: string | null;
    visibility: Visibility;
}

export interface Member {
    id: number;
    role: Role;
    name: string;
    email: string;
}
