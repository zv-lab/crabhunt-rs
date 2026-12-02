import { Form } from '@inertiajs/react';
import { type ReactNode, useId, useRef, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { Plugin, PluginSetting } from '../types/plugin';
import Select from './Select';
import SettingRow from './SettingRow';
import Switch from './Switch';
import TextField from './TextField';

type Values = Plugin['values'];

interface Props {
    plugin: Plugin;
    onDone: () => void;
    /** Shows what the settings will look like, redrawn as they change. */
    preview?: (values: Values) => ReactNode;
}

/** An RFC 3339 timestamp as the `YYYY-MM-DDTHH:mm` a `datetime-local` field holds, in local time. */
function toLocalInput(value: string) {
    if (!value) return '';
    const date = new Date(value);
    const pad = (part: number) => String(part).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A date and time in the administrator's own time zone, sent with its offset so the server keeps the moment. */
function DatetimeField({ setting, value, error }: { setting: PluginSetting; value: string; error?: string }) {
    const t = useTrans();
    const id = useId();
    const [local, setLocal] = useState(() => toLocalInput(value));
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className={ui.label}>
                {t(setting.label)}
            </label>
            <input
                id={id}
                type="datetime-local"
                value={local}
                required={setting.required}
                onChange={(event) => setLocal(event.target.value)}
                aria-invalid={error ? true : undefined}
                className={ui.input}
            />
            <input type="hidden" name={setting.key} value={local ? new Date(local).toISOString() : ''} />
            {error ? (
                <span className={ui.error}>{error}</span>
            ) : (
                <span className={ui.hint}>
                    {setting.help && `${t(setting.help)} `}
                    {t('Times are in :zone.', { zone })}
                </span>
            )}
        </div>
    );
}

interface FieldProps {
    setting: PluginSetting;
    value: string | boolean;
    error?: string;
    /** Called when a control that fires no `change` event of its own, such as a list box, changes. */
    onEdit?: () => void;
}

/** A field for one plugin setting, chosen by its kind. */
function SettingField({ setting, value, error, onEdit }: FieldProps) {
    const t = useTrans();
    const id = useId();
    const label = t(setting.label);
    const help = setting.help ? t(setting.help) : null;

    if (setting.kind === 'toggle') {
        return (
            <SettingRow label={label} hint={help} error={error}>
                {(labelId) => (
                    <Switch name={setting.key} value="true" defaultChecked={value === true} aria-labelledby={labelId} />
                )}
            </SettingRow>
        );
    }

    if (setting.kind === 'datetime') {
        return <DatetimeField setting={setting} value={String(value)} error={error} />;
    }

    if (setting.kind === 'select') {
        return (
            <div className="flex flex-col gap-1.5">
                <label htmlFor={id} className={ui.label}>
                    {label}
                </label>
                <Select
                    id={id}
                    name={setting.key}
                    label={label}
                    defaultValue={String(value)}
                    onChange={onEdit}
                    options={(setting.options ?? []).map((option) => ({ value: option.value, label: t(option.label) }))}
                />
                {error ? <span className={ui.error}>{error}</span> : help && <span className={ui.hint}>{help}</span>}
            </div>
        );
    }

    if (setting.kind === 'textarea') {
        return (
            <div className="flex flex-col gap-1.5">
                <label htmlFor={id} className={ui.label}>
                    {label}
                </label>
                <textarea
                    id={id}
                    name={setting.key}
                    rows={3}
                    defaultValue={String(value)}
                    required={setting.required}
                    maxLength={setting.max ?? undefined}
                    aria-invalid={error ? true : undefined}
                    className={ui.textarea}
                />
                {error ? <span className={ui.error}>{error}</span> : help && <span className={ui.hint}>{help}</span>}
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-1">
            <TextField
                label={label}
                name={setting.key}
                type={setting.kind === 'url' ? 'url' : 'text'}
                defaultValue={String(value)}
                required={setting.required}
                maxLength={setting.max ?? undefined}
                placeholder={setting.kind === 'url' ? 'https://' : undefined}
                error={error}
            />
            {!error && help && <span className={ui.hint}>{help}</span>}
        </div>
    );
}

/** A plugin's settings, laid out from the list LavaCrab PluginKit gives for it. */
export default function PluginSettingsForm({ plugin, onDone, preview }: Props) {
    const t = useTrans();
    const [values, setValues] = useState<Values>(plugin.values);
    const fields = useRef<HTMLDivElement>(null);

    // Read after React redraws, so the hidden fields that carry dates and choices hold the new value.
    const track = () =>
        requestAnimationFrame(() => {
            const form = fields.current?.closest('form');
            if (!form) return;
            const data = new FormData(form);
            setValues(
                Object.fromEntries(
                    plugin.settings.map((setting) => [
                        setting.key,
                        setting.kind === 'toggle'
                            ? data.has(setting.key)
                            : data
                                  .getAll(setting.key)
                                  .filter((entry) => typeof entry === 'string')
                                  .join(''),
                    ]),
                ),
            );
        });

    return (
        <Form
            action={`/manage/plugins/${plugin.key}/settings`}
            method="put"
            options={{ preserveScroll: true }}
            onSuccess={onDone}
            onChange={preview ? track : undefined}
            className="flex flex-col gap-5"
        >
            {({ errors, processing }) => (
                <>
                    {preview && (
                        <div className="flex flex-col gap-2">
                            <p className={ui.label}>{t('Preview')}</p>
                            <div className="overflow-hidden rounded-xl ring-1 ring-neutral-200">{preview(values)}</div>
                        </div>
                    )}
                    <div ref={fields} className="grid gap-5 sm:grid-cols-2">
                        {plugin.settings.map((setting) => (
                            <div
                                key={setting.key}
                                className={
                                    setting.kind === 'textarea' || setting.kind === 'toggle' ? 'sm:col-span-2' : ''
                                }
                            >
                                <SettingField
                                    setting={setting}
                                    value={plugin.values[setting.key] ?? ''}
                                    error={errors[setting.key]}
                                    onEdit={preview ? track : undefined}
                                />
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end gap-2.5">
                        <button type="button" onClick={onDone} className={ui.outlineButton}>
                            {t('Cancel')}
                        </button>
                        <button type="submit" disabled={processing} className={ui.primaryButton}>
                            {t('Save settings')}
                        </button>
                    </div>
                </>
            )}
        </Form>
    );
}
