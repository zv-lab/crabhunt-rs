import { CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTrans } from '../lib/i18n';

interface Props {
    /** What the form is waiting for, such as unsaved changes. */
    status: ReactNode;
    /**
     * Keeps the bar in sight at the bottom of the screen. Edit forms float it only while there is
     * something to save, so a clean form doesn't cover the fields under it.
     */
    floating?: boolean;
    /** The form's buttons. */
    children: ReactNode;
}

/** The buttons of a long settings form, lined up under the field column. */
export default function FormBar({ status, floating = true, children }: Props) {
    return (
        <div
            className={`z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border py-3 pr-3 pl-5 transition lg:ml-[calc(17rem+2.5rem)] ${
                floating
                    ? 'sticky bottom-4 border-neutral-200 bg-white/95 shadow-lg shadow-neutral-900/5 backdrop-blur'
                    : 'border-neutral-200/70 bg-neutral-50/60'
            }`}
        >
            <p className="flex items-center gap-2 text-sm text-neutral-600" aria-live="polite">
                {status}
            </p>
            <div className="flex flex-wrap items-center gap-2">{children}</div>
        </div>
    );
}

/** Whether an edit form has changes waiting, or just saved them, for the bar's status. */
export function SaveStatus({ dirty, saved = false }: { dirty: boolean; saved?: boolean }) {
    const t = useTrans();

    if (dirty) {
        return (
            <>
                <span aria-hidden className="size-2 rounded-full bg-amber-500" />
                {t('You have unsaved changes.')}
            </>
        );
    }
    if (saved) {
        return (
            <>
                <CircleCheck className="size-4 text-emerald-600" aria-hidden />
                {t('Changes saved.')}
            </>
        );
    }

    return t('No unsaved changes.');
}
