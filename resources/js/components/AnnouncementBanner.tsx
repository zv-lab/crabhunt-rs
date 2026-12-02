import { usePage } from '@inertiajs/react';
import { ArrowUpRight, CircleAlert, CircleCheck, Clock, Info, Megaphone, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import type { Announcement } from '../types/plugin';

const tones: Record<Announcement['tone'], { bar: string; chip: string; icon: LucideIcon; link: string }> = {
    info: {
        bar: 'bg-brand-600 text-white',
        chip: 'bg-white/15 ring-white/25',
        icon: Megaphone,
        link: 'bg-white text-brand-700 hover:bg-brand-50',
    },
    success: {
        bar: 'bg-emerald-600 text-white',
        chip: 'bg-white/15 ring-white/25',
        icon: CircleCheck,
        link: 'bg-white text-emerald-700 hover:bg-emerald-50',
    },
    warning: {
        bar: 'bg-amber-300 text-amber-950',
        chip: 'bg-amber-950/10 ring-amber-950/15',
        icon: Info,
        link: 'bg-amber-950 text-amber-50 hover:bg-amber-900',
    },
    danger: {
        bar: 'bg-red-600 text-white',
        chip: 'bg-white/15 ring-white/25',
        icon: CircleAlert,
        link: 'bg-white text-red-700 hover:bg-red-50',
    },
};

interface BarProps {
    announcement: Announcement;
    /** Shows a close button that calls this; left out in previews. */
    onClose?: () => void;
}

/** An announcement as a bar across the page, in its tone. */
export function AnnouncementBar({ announcement, onClose }: BarProps) {
    const t = useTrans();
    const { full } = useDates();
    const { bar, chip, icon: Icon, link } = tones[announcement.tone] ?? tones.info;

    return (
        <div role="status" className={`${bar} px-4 py-2.5 text-sm sm:px-6 lg:px-10`}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className={`grid size-7 shrink-0 place-items-center rounded-full ring-1 ${chip}`}>
                    <Icon className="size-4" aria-hidden />
                </span>
                <p className="min-w-0 flex-[1_1_16rem] leading-relaxed">
                    {announcement.headline && <strong className="mr-1.5 font-semibold">{announcement.headline}</strong>}
                    <span className={announcement.headline ? 'opacity-90' : 'font-medium'}>{announcement.message}</span>
                </p>
                {announcement.ends_at && (
                    <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ${chip}`}
                    >
                        <Clock className="size-3.5" aria-hidden />
                        {t('Until :time', { time: full(announcement.ends_at) })}
                    </span>
                )}
                {announcement.link && (
                    <a
                        href={announcement.link.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shadow-xs transition ${link}`}
                    >
                        {announcement.link.text || t('Read more')}
                        <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                )}
                {announcement.dismissible && onClose && (
                    <button
                        type="button"
                        onClick={onClose}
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

/** Where a closed banner is remembered, by the announcement it showed. */
const CLOSED = 'crabhunt:announcement-closed';

/** The banner the Announcements plugin shares, across the top of every page while it runs. */
export default function AnnouncementBanner() {
    const announcement = usePage().props.plugins?.announcements;
    const [closed, setClosed] = useState(() =>
        typeof window === 'undefined' ? null : window.localStorage.getItem(CLOSED),
    );

    if (!announcement || (announcement.dismissible && closed === announcement.id)) return null;

    return (
        <AnnouncementBar
            announcement={announcement}
            onClose={() => {
                window.localStorage.setItem(CLOSED, announcement.id);
                setClosed(announcement.id);
            }}
        />
    );
}
