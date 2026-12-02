import type { ReactNode } from 'react';

/** A project key or issue reference, set apart above a page title. */
export default function KeyBadge({ children }: { children: ReactNode }) {
    return (
        <span className="w-fit shrink-0 rounded-md bg-white px-2 py-0.5 font-mono text-[13px] font-medium text-neutral-700 ring-1 ring-neutral-200">
            {children}
        </span>
    );
}
