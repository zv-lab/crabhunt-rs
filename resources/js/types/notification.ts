import type { Status } from './issue';

export type NotificationKind = 'assigned' | 'moved' | 'commented' | 'mentioned';

export interface InboxEntry {
    id: number;
    kind: NotificationKind;
    status: Status | null;
    actor: string | null;
    reference: string;
    title: string;
    read: boolean;
    /** The start of the comment a reply or mention came in. */
    excerpt: string | null;
    created_at: string;
}
