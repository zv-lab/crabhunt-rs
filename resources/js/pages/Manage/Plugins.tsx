import { Form, router, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Blocks,
    Download,
    FileUp,
    Megaphone,
    Settings2,
    ShieldCheck,
    Trash2,
    TriangleAlert,
    Upload,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import ConfirmAction from '../../components/ConfirmAction';
import FilterTabs from '../../components/FilterTabs';
import ManageHeader from '../../components/ManageHeader';
import PluginSettingsForm from '../../components/PluginSettingsForm';
import Switch from '../../components/Switch';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';
import type { Plugin, PluginStatus } from '../../types/plugin';

type Filter = 'all' | 'installed' | 'available';

const matches: Record<Filter, (plugin: Plugin) => boolean> = {
    all: () => true,
    installed: (plugin) => plugin.status !== 'available',
    available: (plugin) => plugin.status === 'available',
};

/** Icons for the plugins CrabHunt ships; any other plugin gets the generic one. */
const icons: Record<string, LucideIcon> = {
    announcements: Megaphone,
};

function StatusPill({ status }: { status: PluginStatus }) {
    const t = useTrans();
    const styles: Record<PluginStatus, [string, string]> = {
        enabled: ['bg-emerald-50 text-emerald-700 ring-emerald-200', t('On')],
        disabled: ['bg-neutral-100 text-neutral-600 ring-neutral-200', t('Off')],
        available: ['bg-white text-neutral-500 ring-neutral-200', t('Not installed')],
    };
    const [style, label] = styles[status];

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${style}`}
        >
            {status === 'enabled' && <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />}
            {label}
        </span>
    );
}

/** What a plugin may do, as CrabHunt describes each permission. */
function Permissions({ plugin }: { plugin: Plugin }) {
    const t = useTrans();

    return (
        <ul className="flex flex-col gap-1.5">
            {plugin.permissions.map((permission) => (
                <li key={permission.key} className="flex gap-2 text-sm text-neutral-700">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
                    <span>{t(permission.description)}</span>
                </li>
            ))}
        </ul>
    );
}

function UploadPlugin() {
    const t = useTrans();
    const [chosen, setChosen] = useState<string | null>(null);

    return (
        <Form
            action="/manage/plugins/uploads"
            method="post"
            options={{ preserveScroll: true }}
            resetOnSuccess
            onSuccess={() => setChosen(null)}
            className={`${ui.card} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6`}
        >
            {({ errors, processing }) => (
                <>
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-neutral-50 text-neutral-500 ring-1 ring-neutral-200">
                        <FileUp className="size-6" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2 className="font-semibold text-neutral-950">{t('Upload a plugin')}</h2>
                        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-600">
                            {t(
                                'Plugins built as WebAssembly run in a sandbox and reach only what you allow when installing them.',
                            )}
                        </p>
                        {errors.module && <p className={`mt-2 ${ui.error}`}>{errors.module}</p>}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                        <label
                            className={`${ui.smallButton} cursor-pointer focus-within:ring-2 focus-within:ring-brand-500`}
                        >
                            <input
                                type="file"
                                name="module"
                                accept=".wasm,application/wasm"
                                required
                                onChange={(event) => setChosen(event.target.files?.[0]?.name ?? null)}
                                className="sr-only"
                            />
                            <span className="max-w-48 truncate">{chosen ?? t('Choose a .wasm file')}</span>
                        </label>
                        <button type="submit" disabled={processing || !chosen} className={`${ui.primaryButton} h-9`}>
                            <Upload className="size-4" aria-hidden />
                            {t('Upload')}
                        </button>
                    </div>
                </>
            )}
        </Form>
    );
}

function PluginCard({ plugin, names }: { plugin: Plugin; names: Record<string, string> }) {
    const t = useTrans();
    const { errors } = usePage().props as { errors?: Record<string, string> };
    const [configuring, setConfiguring] = useState(false);
    const [acted, setActed] = useState(false);
    const Icon = icons[plugin.key] ?? Blocks;
    const installed = plugin.status !== 'available';
    const uploaded = plugin.source === 'wasm';
    const nameOf = (key: string) => names[key] ?? key;
    const act = (method: 'post' | 'delete', path: string) => {
        setActed(true);
        router.visit(`/manage/plugins/${plugin.key}/${path}`, { method, preserveScroll: true });
    };

    return (
        <li className={`${ui.card} overflow-hidden`}>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
                <span
                    className={`grid size-12 shrink-0 place-items-center rounded-xl ring-1 ${
                        plugin.status === 'enabled'
                            ? 'bg-brand-50 text-brand-600 ring-brand-100'
                            : 'bg-neutral-50 text-neutral-400 ring-neutral-200'
                    }`}
                >
                    <Icon className="size-6" strokeWidth={1.75} aria-hidden />
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h2 className="font-semibold text-neutral-950">{t(plugin.name)}</h2>
                        <span className="font-mono text-xs text-neutral-500">v{plugin.version}</span>
                        <StatusPill status={plugin.status} />
                        {uploaded && (
                            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-brand-100">
                                {t('Uploaded')}
                            </span>
                        )}
                    </div>
                    <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-neutral-600">
                        {t(plugin.description)}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                        {plugin.author && <span>{t('By :author', { author: plugin.author })}</span>}
                        {plugin.installed_version && (
                            <span>{t('Updated from :version', { version: plugin.installed_version })}</span>
                        )}
                        {plugin.requires.length > 0 && (
                            <span>{t('Needs :plugins', { plugins: plugin.requires.map(nameOf).join(', ') })}</span>
                        )}
                        {plugin.url && (
                            <a
                                href={plugin.url}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="inline-flex items-center gap-0.5 font-medium text-brand-700 hover:text-brand-900"
                            >
                                {t('Learn more')}
                                <ArrowUpRight className="size-3" aria-hidden />
                            </a>
                        )}
                    </p>
                    {plugin.missing.length > 0 && (
                        <p className="mt-3 flex items-center gap-2 text-sm text-amber-800">
                            <TriangleAlert className="size-4 shrink-0" aria-hidden />
                            {t('Turn on :plugins first.', { plugins: plugin.missing.map(nameOf).join(', ') })}
                        </p>
                    )}
                    {installed && plugin.permissions.length > 0 && (
                        <details className="mt-3 text-sm">
                            <summary className="cursor-pointer font-medium text-neutral-700 hover:text-neutral-950">
                                {t('What it may do')}
                            </summary>
                            <div className="mt-2">
                                <Permissions plugin={plugin} />
                            </div>
                        </details>
                    )}
                    {acted && errors?.plugin && <p className={`mt-3 ${ui.error}`}>{errors.plugin}</p>}
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                    {installed ? (
                        <>
                            {plugin.settings.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setConfiguring((open) => !open)}
                                    aria-expanded={configuring}
                                    className={ui.smallButton}
                                >
                                    <Settings2 className="size-3.5" aria-hidden />
                                    {t('Settings')}
                                </button>
                            )}
                            <ConfirmAction
                                href={`/manage/plugins/${plugin.key}/installation`}
                                preserveScroll
                                title={t('Uninstall :name?', { name: t(plugin.name) })}
                                message={t('Its settings are removed. You can install it again later.')}
                                confirmLabel={t('Uninstall')}
                                label={t('Uninstall :name', { name: t(plugin.name) })}
                                className={`${ui.smallButton} hover:border-red-200 hover:text-red-700`}
                            >
                                <Trash2 className="size-3.5" aria-hidden />
                            </ConfirmAction>
                            <Switch
                                checked={plugin.status === 'enabled'}
                                onChange={(event) => act(event.target.checked ? 'post' : 'delete', 'activation')}
                                aria-label={t('Turn :name on or off', { name: t(plugin.name) })}
                            />
                        </>
                    ) : (
                        <>
                            {uploaded && (
                                <ConfirmAction
                                    href={`/manage/plugins/${plugin.key}/upload`}
                                    preserveScroll
                                    onSuccess={() => setActed(true)}
                                    title={t('Delete :name?', { name: plugin.name })}
                                    message={t('The upload and everything it stored are deleted.')}
                                    confirmLabel={t('Delete')}
                                    label={t('Delete :name', { name: plugin.name })}
                                    className={`${ui.smallButton} hover:border-red-200 hover:text-red-700`}
                                >
                                    <Trash2 className="size-3.5" aria-hidden />
                                </ConfirmAction>
                            )}
                            {plugin.permissions.length > 0 && plugin.missing.length === 0 ? (
                                <ConfirmAction
                                    href={`/manage/plugins/${plugin.key}/installation`}
                                    method="post"
                                    preserveScroll
                                    tone="confirm"
                                    icon={ShieldCheck}
                                    title={t('Install :name?', { name: t(plugin.name) })}
                                    message={
                                        <>
                                            <p className="mb-3">{t('Once on, it may:')}</p>
                                            <Permissions plugin={plugin} />
                                        </>
                                    }
                                    confirmLabel={t('Install')}
                                    className={`${ui.primaryButton} h-9`}
                                >
                                    <Download className="size-4" aria-hidden />
                                    {t('Install')}
                                </ConfirmAction>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => act('post', 'installation')}
                                    disabled={plugin.missing.length > 0}
                                    className={`${ui.primaryButton} h-9`}
                                >
                                    <Download className="size-4" aria-hidden />
                                    {t('Install')}
                                </button>
                            )}
                        </>
                    )}
                </div>
            </div>

            {installed && configuring && (
                <div className="border-t border-neutral-100 bg-neutral-50/60 p-5 sm:p-6">
                    <PluginSettingsForm plugin={plugin} onDone={() => setConfiguring(false)} />
                </div>
            )}
        </li>
    );
}

export default function Plugins({ plugins }: { plugins: Plugin[] }) {
    const t = useTrans();
    const [shown, setShown] = useState<Filter>('all');
    const names = Object.fromEntries(plugins.map((plugin) => [plugin.key, t(plugin.name)]));
    const visible = plugins.filter(matches[shown]);
    const on = plugins.filter((plugin) => plugin.status === 'enabled').length;

    return (
        <AppLayout
            title={t('Plugins')}
            breadcrumbs={[{ label: t('Manage'), href: '/manage' }, { label: t('Plugins') }]}
        >
            <ManageHeader current="plugins">
                <p className="text-[15px] text-neutral-600">
                    {t(':on of :total plugins are on.', { on: String(on), total: String(plugins.length) })}
                </p>
            </ManageHeader>

            <div className="flex flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10">
                <UploadPlugin />

                <FilterTabs
                    label={t('Filter plugins')}
                    tabs={(
                        [
                            ['all', t('All')],
                            ['installed', t('Installed')],
                            ['available', t('Available')],
                        ] as const
                    ).map(([value, label]) => ({ value, label, count: plugins.filter(matches[value]).length }))}
                    value={shown}
                    onChange={setShown}
                />

                {visible.length === 0 ? (
                    <div className={`${ui.card} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
                        <Blocks className="size-9 text-neutral-300" aria-hidden />
                        <p className="text-neutral-600">
                            {shown === 'installed'
                                ? t('No plugins are installed yet.')
                                : t('Every plugin is installed.')}
                        </p>
                    </div>
                ) : (
                    <ul className="flex flex-col gap-4">
                        {visible.map((plugin) => (
                            <PluginCard key={plugin.key} plugin={plugin} names={names} />
                        ))}
                    </ul>
                )}
            </div>
        </AppLayout>
    );
}
