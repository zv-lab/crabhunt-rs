import '@inertiajs/core';
import type { Locale } from '../lib/i18n';
import type { SharedAnnouncements } from './announcement';

export interface User {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            locale: Locale;
            status: string | null;
            auth: { user: User | null; unread: number };
            sso: { name: string } | null;
            /** What each plugin that is on hands to every page, by its key. */
            plugins: Record<string, unknown>;
            /** The Announcements plugin's banners and writers, while it is on. */
            announcements: SharedAnnouncements | null;
            /** Whether the Source Control plugin is on. */
            source_control: boolean;
        };
    }
}
