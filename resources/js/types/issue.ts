import type { AttachmentFile } from './attachment';

export type Category = 'bug' | 'feature' | 'improvement' | 'task';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';
export type Severity = 'trivial' | 'minor' | 'major' | 'critical';
export type Status = 'new' | 'in_progress' | 'resolved' | 'closed';

export const categories: Category[] = ['bug', 'feature', 'improvement', 'task'];
export const priorities: Priority[] = ['low', 'normal', 'high', 'urgent'];
export const severities: Severity[] = ['trivial', 'minor', 'major', 'critical'];
export const statuses: Status[] = ['new', 'in_progress', 'resolved', 'closed'];

/** An issue as issue lists show it. */
export interface IssueSummary {
    number: number;
    reference: string;
    title: string;
    category: Category;
    priority: Priority;
    severity: Severity;
    status: Status;
    assignee: string | null;
    updated_at: string;
}

/** The editable fields of an issue, as the edit form receives them. */
export interface Issue {
    number: number;
    title: string;
    description: string | null;
    category: Category;
    priority: Priority;
    severity: Severity;
    status: Status;
    assignee_id: number | null;
}

export interface IssueDetail extends Omit<IssueSummary, 'assignee'> {
    description: string | null;
    reporter: string;
    assignee: string | null;
    assignee_id: number | null;
    created_at: string;
}

/** The issue before or after another one in the same project. */
export interface Neighbour {
    number: number;
    title: string;
}

interface Entry {
    id: number;
    user: string | null;
    created_at: string;
}

/** One entry in an issue's timeline. */
export type Activity =
    | (Entry & {
          type: 'comment';
          /** The name of the plugin that posted it, for comments plugins post. */
          plugin: string | null;
          body: string;
          attachments: AttachmentFile[];
          edited: boolean;
          can_update: boolean;
          can_delete: boolean;
      })
    | (Entry & { type: 'status'; from: Status; to: Status; note: string | null })
    | (Entry & { type: 'change'; field: string; old: string | null; new: string | null })
    | (Entry & {
          type: 'commit';
          sha: string;
          short_sha: string;
          message: string;
          /** The commit's page on the source host. */
          url: string | null;
          /** The commit's page here. */
          href: string;
          branch: string | null;
          /** Whether the message said the commit fixes the issue. */
          closes: boolean;
          /** Whether someone linked it by hand; `user` is then who did. */
          manual: boolean;
      });

export interface Assignee {
    id: number;
    name: string;
}
