import type { Role } from './project';

export type Tone = 'info' | 'success' | 'warning' | 'danger';

/** An announcement as a banner shows it. */
export interface Banner {
    id: number;
    title: string;
    /** Markdown. */
    message: string;
    tone: Tone;
    /** When it comes down, as an RFC 3339 timestamp. */
    ends_at: string | null;
    dismissible: boolean;
    /** The key of the project whose pages it shows on; empty for every page. */
    project: string | null;
}

/** What the Announcements plugin hands every page while it is on. */
export interface SharedAnnouncements {
    banners: Banner[];
    /** Which announcements the viewer writes: every one, their projects' only, or none. */
    writes: 'all' | 'projects' | null;
}

/** An announcement in a list of the ones someone writes. */
export interface AnnouncementRow {
    id: number;
    title: string;
    message: string;
    tone: Tone;
    audience: Role | null;
    project: { key: string; name: string } | null;
    phase: 'scheduled' | 'live' | 'ended';
    starts_at: string | null;
    ends_at: string | null;
    dismissible: boolean;
    /** How many people closed it. */
    dismissals: number;
    created_at: string;
}

/** An announcement as its form edits it. */
export interface AnnouncementInput {
    id: number;
    project_id: number | null;
    title: string;
    message: string;
    tone: Tone;
    audience: Role | null;
    starts_at: string | null;
    ends_at: string | null;
    dismissible: boolean;
}

/** A project an announcement may be for. */
export interface ProjectChoice {
    id: number;
    key: string;
    name: string;
}
