import { usePage } from '@inertiajs/react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import type { StatusChange } from '../types/issue';
import Avatar from './Avatar';

interface Props {
    reporter: string;
    reportedAt: string;
    changes: StatusChange[];
}

export default function IssueHistory({ reporter, reportedAt, changes }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const { locale } = usePage().props;

    const date = (value: string) =>
        new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

    const entries = [
        {
            key: 'reported',
            who: reporter,
            what: t(':name reported this issue', { name: reporter }),
            note: null,
            at: reportedAt,
        },
        ...changes.map((change) => {
            const name = change.user ?? t('A deleted user');

            return {
                key: String(change.id),
                who: name,
                what: t(':name moved it from :from to :to', {
                    name,
                    from: labels.status(change.from),
                    to: labels.status(change.to),
                }),
                note: change.note,
                at: change.created_at,
            };
        }),
    ];

    return (
        <ol className="relative flex flex-col gap-6">
            <span aria-hidden className="absolute top-4 bottom-4 left-4 w-px bg-neutral-200" />
            {entries.map((entry) => (
                <li key={entry.key} className="relative flex gap-4">
                    <Avatar name={entry.who} size="sm" className="ring-4 ring-white" />
                    <div className="min-w-0 flex-1 pt-1">
                        <p className="text-sm text-neutral-800">{entry.what}</p>
                        <time dateTime={entry.at} className="text-xs text-neutral-500">
                            {date(entry.at)}
                        </time>
                        {entry.note && (
                            <p className="mt-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line text-neutral-700">
                                {entry.note}
                            </p>
                        )}
                    </div>
                </li>
            ))}
        </ol>
    );
}
