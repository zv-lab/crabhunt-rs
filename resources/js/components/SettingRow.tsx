import { type ReactNode, useId } from 'react';
import { ui } from '../lib/ui';

interface Props {
    label: string;
    hint?: ReactNode;
    error?: string;
    /** The control, given the id of the label so it can point at it with `aria-labelledby`. */
    children: (labelId: string) => ReactNode;
}

/** One setting on a line: what it is on the left, its switch or menu on the right. */
export default function SettingRow({ label, hint, error, children }: Props) {
    const labelId = useId();

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p id={labelId} className="text-sm font-medium text-neutral-900">
                        {label}
                    </p>
                    {hint && <p className="mt-0.5 text-sm text-neutral-500">{hint}</p>}
                </div>
                <div className="shrink-0">{children(labelId)}</div>
            </div>
            {error && <span className={ui.error}>{error}</span>}
        </div>
    );
}
