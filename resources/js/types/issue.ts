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
    created_at: string;
}

export interface StatusChange {
    id: number;
    user: string | null;
    from: Status;
    to: Status;
    note: string | null;
    created_at: string;
}

export interface Assignee {
    id: number;
    name: string;
}
