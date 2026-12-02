import type { ReactNode } from 'react';

interface Props {
    /** What the form is waiting for, such as unsaved changes. */
    status: ReactNode;
    /** The form's buttons. */
    children: ReactNode;
}

/** The buttons of a long settings form, kept in sight at the bottom of the screen under the field column. */
export default function FormBar({ status, children }: Props) {
    return (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white/95 py-3 pr-3 pl-5 shadow-lg shadow-neutral-900/5 backdrop-blur lg:ml-[calc(17rem+2.5rem)]">
            <p className="flex items-center gap-2 text-sm text-neutral-600" aria-live="polite">
                {status}
            </p>
            <div className="flex flex-wrap items-center gap-2">{children}</div>
        </div>
    );
}
