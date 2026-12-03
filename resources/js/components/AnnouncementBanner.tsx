import { router, usePage } from '@inertiajs/react';
import { CircleAlert, CircleCheck, Clock, Info, Megaphone, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import type { Banner, Tone } from '../types/announcement';
import Markdown from './Markdown';

export const tones: Record<Tone, { bar: string; chip: string; icon: LucideIcon }> = {
    info: { bar: 'bg-brand-600 text-white', chip: 'bg-white/15 ring-white/25', icon: Megaphone },
    success: { bar: 'bg-emerald-600 text-white', chip: 'bg-white/15 ring-white/25', icon: CircleCheck },
    warning: { bar: 'bg-amber-300 text-amber-950', chip: 'bg-amber-950/10 ring-amber-950/15', icon: Info },
    danger: { bar: 'bg-red-600 text-white', chip: 'bg-white/15 ring-white/25', icon: CircleAlert },
};

interface BarProps {
    announcement: Pick<Banner, 'title' | 'message' | 'tone' | 'ends_at'>;
    /** Shows a close button that calls this; left out in previews and for banners that stay. */
    onClose?: () => void;
    /** Says which of several running announcements this is, such as "2 of 3". */
    position?: string;
}

/** An announcement as a bar across the page, in its tone. */
export function AnnouncementBar({ announcement, onClose, position }: BarProps) {
    const t = useTrans();
    const { full } = useDates();
    const { bar, chip, icon: Icon } = tones[announcement.tone] ?? tones.info;

    return (
        <div role="status" className={`${bar} px-4 py-2.5 text-sm sm:px-6 lg:px-10`}>
            <div className="flex items-start gap-3">
                <span className={`mt-px grid size-7 shrink-0 place-items-center rounded-full ring-1 ${chip}`}>
                    <Icon className="size-4" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
                    <strong className="font-semibold">{announcement.title}</strong>
                    <Markdown
                        text={announcement.message}
                        className="min-w-0 flex-[1_1_16rem] text-sm text-inherit opacity-95 [&_a]:text-inherit [&_a]:underline [&_code]:bg-black/10 [&_code]:text-inherit [&_p]:my-0.5 [&_strong]:text-inherit"
                    />
                    {(announcement.ends_at || position) && (
                        <span className="flex flex-wrap items-center gap-1.5">
                            {announcement.ends_at && (
                                <span
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ${chip}`}
                                >
                                    <Clock className="size-3.5" aria-hidden />
                                    {t('Until :time', { time: full(announcement.ends_at) })}
                                </span>
                            )}
                            {position && (
                                <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ring-1 ${chip}`}>
                                    {position}
                                </span>
                            )}
                        </span>
                    )}
                </div>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('Close announcement')}
                        className="-mr-1 cursor-pointer rounded-md p-1 opacity-80 transition hover:bg-black/10 hover:opacity-100"
                    >
                        <X className="size-4" aria-hidden />
                    </button>
                )}
            </div>
        </div>
    );
}

// Pages shown so far, so each page view shows the next of several running announcements.
let views = 0;
if (typeof window !== 'undefined') {
    router.on('navigate', () => {
        views += 1;
    });
}

/**
 * The announcements meant for the viewer, at the top of the page: those for every page, and on
 * a project's pages those for that project. With several running, each page shows the next.
 */
export default function AnnouncementBanner() {
    const t = useTrans();
    const page = usePage();
    const [view] = useState(views);
    const [closed, setClosed] = useState<number[]>([]);
    const project = (page.props as { project?: { key?: string } }).project?.key;

    const shown = (page.props.announcements?.banners ?? []).filter(
        (banner) => !closed.includes(banner.id) && (banner.project === null || banner.project === project),
    );
    if (shown.length === 0) return null;

    const index = view % shown.length;
    const banner = shown[index];
    const close = () => {
        setClosed((closed) => [...closed, banner.id]);
        router.post(`/announcements/${banner.id}/dismissal`, {}, { preserveScroll: true, preserveState: true });
    };

    return (
        <AnnouncementBar
            announcement={banner}
            onClose={banner.dismissible ? close : undefined}
            position={
                shown.length > 1
                    ? t(':index of :count', { index: String(index + 1), count: String(shown.length) })
                    : undefined
            }
        />
    );
}
