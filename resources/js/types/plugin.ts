export type PluginStatus = 'available' | 'disabled' | 'enabled';

/** One thing an administrator can set on a plugin, as LavaCrab PluginKit describes it. */
export interface PluginSetting {
    key: string;
    label: string;
    help: string | null;
    kind: 'text' | 'textarea' | 'url' | 'toggle' | 'select';
    options?: { value: string; label: string }[];
    required: boolean;
    max: number | null;
}

export interface Plugin {
    key: string;
    name: string;
    description: string;
    version: string;
    /** The version that was installed, when it differs from `version`. */
    installed_version: string | null;
    author: string | null;
    url: string | null;
    status: PluginStatus;
    requires: string[];
    /** Required plugins that are off. */
    missing: string[];
    /** Plugins that are on and need this one. */
    needed_by: string[];
    settings: PluginSetting[];
    values: Record<string, string | boolean>;
}

/** The banner the Announcements plugin shares while it is on. */
export interface Announcement {
    id: string;
    message: string;
    tone: 'info' | 'success' | 'warning' | 'danger';
    link: { text: string; url: string } | null;
    dismissible: boolean;
}
