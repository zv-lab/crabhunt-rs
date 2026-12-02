export type PluginStatus = 'available' | 'disabled' | 'enabled';

/** One thing an administrator can set on a plugin, as LavaCrab PluginKit describes it. */
export interface PluginSetting {
    key: string;
    label: string;
    help: string | null;
    kind: 'text' | 'textarea' | 'url' | 'toggle' | 'select' | 'datetime';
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
    /** Where the plugin comes from: `bundled` when compiled in, `wasm` when uploaded. */
    source: string;
    status: PluginStatus;
    requires: string[];
    /** Required plugins that are off. */
    missing: string[];
    /** Plugins that are on and need this one. */
    needed_by: string[];
    /** What the plugin may do, for an administrator to review before installing it. */
    permissions: { key: string; description: string }[];
    settings: PluginSetting[];
    values: Record<string, string | boolean>;
}

/** The banner the Announcements plugin shares while it is on. */
export interface Announcement {
    id: string;
    headline: string | null;
    message: string;
    tone: 'info' | 'success' | 'warning' | 'danger';
    link: { text: string; url: string } | null;
    dismissible: boolean;
    /** When a scheduled announcement comes down, as an RFC 3339 timestamp. */
    ends_at: string | null;
}

/** The plugin engine CrabHunt runs on: LavaCrab PluginKit and its WebAssembly sandbox. */
export interface PluginEngine {
    version: string;
    wasm_version: string;
    /** The WIT package uploaded plugins are built against, such as `lavacrab:plugin@0.1.0`. */
    contract: string;
    sandbox: { memory: number; timeout_ms: number; upload: number; share_for_ms: number };
}
