import type { ReactNode } from 'react';

interface Props {
    title: string;
    description: string;
    /** Danger zones get a red heading and border. */
    tone?: 'default' | 'danger';
    children: ReactNode;
    /** The row of buttons under the fields, such as Save. */
    footer?: ReactNode;
}

/** One group of settings: what it is on the left, the fields in a card on the right. */
export default function SettingsSection({ title, description, tone = 'default', children, footer }: Props) {
    const danger = tone === 'danger';

    return (
        <section className="grid gap-x-10 gap-y-4 border-t border-neutral-200/80 pt-8 first:border-t-0 first:pt-0 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
            <div>
                <h2 className={`font-semibold ${danger ? 'text-red-700' : 'text-neutral-950'}`}>{title}</h2>
                <p className="mt-1 text-sm leading-relaxed text-neutral-500">{description}</p>
            </div>
            <div
                className={`overflow-hidden rounded-2xl border bg-white shadow-xs ${danger ? 'border-red-200' : 'border-neutral-200'}`}
            >
                <div className="flex flex-col gap-6 p-6">{children}</div>
                {footer && (
                    <div
                        className={`flex flex-wrap items-center justify-end gap-3 border-t px-6 py-3.5 ${
                            danger ? 'border-red-100 bg-red-50/50' : 'border-neutral-100 bg-neutral-50/70'
                        }`}
                    >
                        {footer}
                    </div>
                )}
            </div>
        </section>
    );
}
