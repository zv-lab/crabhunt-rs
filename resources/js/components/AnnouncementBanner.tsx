import { usePage } from '@inertiajs/react';
import { ArrowUpRight, CircleAlert, CircleCheck, Info, Megaphone, X } from 'lucide-react';
import { useState } from 'react';
import { useTrans } from '../lib/i18n';
import type { Announcement } from '../types/plugin';

const tones: Record<Announcement['tone'], { bar: string; icon: typeof Info; link: string }> = {
    info: { bar: 'bg-brand-600 text-white', icon: Megaphone, link: 'text-white decoration-white/50' },
    success: { bar: 'bg-emerald-600 text-white', icon: CircleCheck, link: 'text-white decoration-white/50' },
    warning: { bar: 'bg-amber-300 text-amber-950', icon: Info, link: 'text-amber-950 decoration-amber-950/40' },
    danger: { bar: 'bg-red-600 text-white', icon: CircleAlert, link: 'text-white decoration-white/50' },
};

/** Where a closed banner is remembered, by the message it showed. */
const CLOSED = 'crabhunt:announcement-closed';

/** The banner the Announcements plugin shares, across the top of every page while it is on. */
export default function AnnouncementBanner() {
    const announcement = usePage().props.plugins?.announcements;
    const t = useTrans();
    const [closed, setClosed] = useState(() =>
        typeof window === 'undefined' ? null : window.localStorage.getItem(CLOSED),
    );

    if (!announcement || (announcement.dismissible && closed === announcement.id)) return null;

    const { bar, icon: Icon, link } = tones[announcement.tone] ?? tones.info;
    const close = () => {
        window.localStorage.setItem(CLOSED, announcement.id);
        setClosed(announcement.id);
    };

    return (
        <div role="status" className={`${bar} px-4 py-2.5 text-sm sm:px-6 lg:px-10`}>
            <div className="flex items-start gap-3">
                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p className="min-w-0 flex-1 leading-relaxed">
                    <span className="font-medium">{announcement.message}</span>
                    {announcement.link && (
                        <a
                            href={announcement.link.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            className={`ml-2 inline-flex items-center gap-0.5 font-semibold whitespace-nowrap underline underline-offset-2 ${link}`}
                        >
                            {announcement.link.text || t('Read more')}
                            <ArrowUpRight className="size-3.5" aria-hidden />
                        </a>
                    )}
                </p>
                {announcement.dismissible && (
                    <button
                        type="button"
                        onClick={close}
                        aria-label={t('Close announcement')}
                        className="-my-1 -mr-1 cursor-pointer rounded-md p-1 opacity-80 transition hover:bg-black/10 hover:opacity-100"
                    >
                        <X className="size-4" aria-hidden />
                    </button>
                )}
            </div>
        </div>
    );
}
