import { useId, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';

interface Props {
    name: string;
    label: string;
    /** An RFC 3339 timestamp, or empty. */
    value: string | null;
    required?: boolean;
    help?: string | null;
    error?: string;
    /** Called once the hidden field holds the new moment. */
    onEdit?: () => void;
}

/** An RFC 3339 timestamp as the `YYYY-MM-DDTHH:mm` a `datetime-local` field holds, in local time. */
function toLocalInput(value: string | null) {
    if (!value) return '';
    const date = new Date(value);
    const pad = (part: number) => String(part).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A date and time in the user's own time zone, sent with its offset so the server keeps the moment. */
export default function DatetimeField({ name, label, value, required, help, error, onEdit }: Props) {
    const t = useTrans();
    const id = useId();
    const [local, setLocal] = useState(() => toLocalInput(value));
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={id} className={ui.label}>
                {label}
            </label>
            <input
                id={id}
                type="datetime-local"
                value={local}
                required={required}
                onChange={(event) => {
                    setLocal(event.target.value);
                    onEdit?.();
                }}
                aria-invalid={error ? true : undefined}
                className={ui.input}
            />
            <input type="hidden" name={name} value={local ? new Date(local).toISOString() : ''} />
            {error ? (
                <span className={ui.error}>{error}</span>
            ) : (
                <span className={ui.hint}>
                    {help && `${help} `}
                    {t('Times are in :zone.', { zone })}
                </span>
            )}
        </div>
    );
}
