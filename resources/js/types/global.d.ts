import '@inertiajs/core';
import type { Locale } from '../lib/i18n';

export interface User {
    id: number;
    name: string;
    email: string;
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            locale: Locale;
            status: string | null;
            auth: { user: User | null; unread: number };
            sso: { name: string } | null;
        };
    }
}
