import { Form } from '@inertiajs/react';
import { useId } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { Plugin, PluginSetting } from '../types/plugin';
import DatetimeField from './DatetimeField';
import Select from './Select';
import SettingRow from './SettingRow';
import Switch from './Switch';
import TextField from './TextField';

interface Props {
    plugin: Plugin;
    onDone: () => void;
}

interface FieldProps {
    setting: PluginSetting;
    value: string | boolean;
    error?: string;
}

/** A field for one plugin setting, chosen by its kind. */
function SettingField({ setting, value, error }: FieldProps) {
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
        return (
            <DatetimeField
                name={setting.key}
                label={label}
                value={String(value)}
                required={setting.required}
                help={help}
                error={error}
            />
        );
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
export default function PluginSettingsForm({ plugin, onDone }: Props) {
    const t = useTrans();

    return (
        <Form
            action={`/manage/plugins/${plugin.key}/settings`}
            method="put"
            options={{ preserveScroll: true }}
            onSuccess={onDone}
            className="flex flex-col gap-5"
        >
            {({ errors, processing }) => (
                <>
                    <div className="grid gap-5 sm:grid-cols-2">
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
