import { Link } from '@inertiajs/react';
import { Megaphone, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { AnnouncementRow } from '../types/announcement';
import { tones } from './AnnouncementBanner';
import ConfirmAction from './ConfirmAction';
import FilterTabs from './FilterTabs';

type Filter = 'all' | AnnouncementRow['phase'];

interface Props {
    announcements: AnnouncementRow[];
    /** Whether rows name their project, for a list across projects. */
    showProject: boolean;
    newHref: string;
}

/** The announcements someone writes, by where they are in their schedule. */
export default function AnnouncementList({ announcements, showProject, newHref }: Props) {
    const t = useTrans();
    const { full } = useDates();
    const [shown, setShown] = useState<Filter>('all');

    const phases: Record<AnnouncementRow['phase'], [string, string]> = {
        live: [t('Showing'), 'bg-emerald-50 text-emerald-700 ring-emerald-200'],
        scheduled: [t('Scheduled'), 'bg-amber-50 text-amber-800 ring-amber-200'],
        ended: [t('Ended'), 'bg-neutral-100 text-neutral-600 ring-neutral-200'],
    };
    const audiences: Record<string, string> = {
        viewer: t('Members'),
        reporter: t('Reporters and up'),
        developer: t('Developers and up'),
        manager: t('Managers'),
    };
    const filters: { value: Filter; label: string }[] = [
        { value: 'all', label: t('All') },
        { value: 'live', label: t('Showing') },
        { value: 'scheduled', label: t('Scheduled') },
        { value: 'ended', label: t('Ended') },
    ];
    const visible = announcements.filter((row) => shown === 'all' || row.phase === shown);

    const schedule = (row: AnnouncementRow) => {
        if (row.starts_at && row.ends_at) {
            return t(':start to :end', { start: full(row.starts_at), end: full(row.ends_at) });
        }
        if (row.starts_at) return t('From :time', { time: full(row.starts_at) });
        if (row.ends_at) return t('Until :time', { time: full(row.ends_at) });
        return t('Until it is deleted');
    };

    return (
        <section className={`${ui.card} overflow-hidden`}>
            <div className="flex flex-col gap-3 border-b border-neutral-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                <FilterTabs
                    label={t('Filter announcements')}
                    tabs={filters.map(({ value, label }) => ({
                        value,
                        label,
                        count: announcements.filter((row) => value === 'all' || row.phase === value).length,
                    }))}
                    value={shown}
                    onChange={setShown}
                />
                <Link href={newHref} className={ui.primaryButton}>
                    <Megaphone className="size-4" aria-hidden />
                    {t('New announcement')}
                </Link>
            </div>

            {visible.length === 0 ? (
                <p className="px-6 py-14 text-center text-sm text-neutral-500">
                    {announcements.length === 0
                        ? t('No announcements yet. A new one shows at the top of the pages for the people you choose.')
                        : t('No announcements here.')}
                </p>
            ) : (
                <ul className="divide-y divide-neutral-100">
                    {visible.map((row) => {
                        const { icon: Icon, bar } = tones[row.tone] ?? tones.info;
                        const [phase, phaseStyle] = phases[row.phase];

                        return (
                            <li key={row.id} className="flex items-start gap-4 px-5 py-4 sm:px-6">
                                <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-full ${bar}`}>
                                    <Icon className="size-4" aria-hidden />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Link
                                            href={`/announcements/${row.id}/edit`}
                                            className="font-medium text-neutral-950 hover:text-brand-700"
                                        >
                                            {row.title}
                                        </Link>
                                        <span
                                            className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${phaseStyle}`}
                                        >
                                            {phase}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 line-clamp-1 text-sm text-neutral-600">{row.message}</p>
                                    <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-neutral-500">
                                        {showProject && (
                                            <span>{row.project ? row.project.key : t('Every project')}</span>
                                        )}
                                        <span>
                                            {row.audience ? audiences[row.audience] : t('Everyone who can see it')}
                                        </span>
                                        <span>{schedule(row)}</span>
                                        <span>
                                            {row.dismissible
                                                ? t(
                                                      row.dismissals === 1
                                                          ? 'Closed by 1 person'
                                                          : 'Closed by :count people',
                                                      {
                                                          count: String(row.dismissals),
                                                      },
                                                  )
                                                : t('Stays up for everyone')}
                                        </span>
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1">
                                    <Link
                                        href={`/announcements/${row.id}/edit`}
                                        aria-label={t('Edit :title', { title: row.title })}
                                        title={t('Edit')}
                                        className={ui.iconButton}
                                    >
                                        <Pencil className="size-4" aria-hidden />
                                    </Link>
                                    <ConfirmAction
                                        href={`/announcements/${row.id}`}
                                        title={t('Delete :title?', { title: row.title })}
                                        message={t('It comes down from every page at once.')}
                                        confirmLabel={t('Delete announcement')}
                                        label={t('Delete :title', { title: row.title })}
                                        preserveScroll
                                        className={ui.iconButton}
                                    >
                                        <Trash2 className="size-4" aria-hidden />
                                    </ConfirmAction>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
