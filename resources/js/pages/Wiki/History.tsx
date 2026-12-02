import { Link } from '@inertiajs/react';
import { RotateCcw } from 'lucide-react';
import Avatar from '../../components/Avatar';
import ConfirmAction from '../../components/ConfirmAction';
import WikiLayout from '../../components/WikiLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';
import { wikiUrl } from '../../lib/wiki';
import type { Project } from '../../types/project';
import type { PageLink, Revision } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    pages: PageLink[];
    page: PageLink;
    revisions: Revision[];
    can_restore: boolean;
}

export default function History({ project, manages, pages, page, revisions, can_restore }: Props) {
    const t = useTrans();
    const { full, ago } = useDates();
    const url = wikiUrl(project.key, page.slug);

    return (
        <WikiLayout
            project={project}
            manages={manages}
            pages={pages}
            title={t('History of :title', { title: page.title })}
            current={page.slug}
            crumbs={[{ label: page.title, href: url }, { label: t('History') }]}
            intro={
                <p className="text-[15px] text-neutral-600">
                    {t('Every save is kept. Open a revision to see what changed, or bring it back.')}
                </p>
            }
        >
            <ol className={`${ui.card} divide-y divide-neutral-100`}>
                {revisions.map((revision, index) => (
                    <li key={revision.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                        <Avatar name={revision.author ?? '?'} size="sm" />
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <Link
                                href={`${url}/revisions/${revision.number}`}
                                className="font-medium text-neutral-950 hover:text-brand-700"
                            >
                                {t('Revision :number', { number: String(revision.number) })}
                                {index === 0 && (
                                    <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-brand-100">
                                        {t('Current')}
                                    </span>
                                )}
                            </Link>
                            <span className="text-sm break-words text-neutral-600">
                                {revision.restored_from !== null
                                    ? t('Restored revision :number', {
                                          number: String(revision.restored_from),
                                      })
                                    : (revision.summary ??
                                      (revision.number === 1 ? t('Created the page') : t('No summary')))}
                            </span>
                        </div>
                        <span className="text-sm text-neutral-500">
                            {revision.author ?? t('Deleted user')} ·{' '}
                            <time dateTime={revision.created_at} title={full(revision.created_at)}>
                                {ago(revision.created_at)}
                            </time>
                        </span>
                        {can_restore && index > 0 && (
                            <ConfirmAction
                                href={`${url}/revisions/${revision.number}/restoration`}
                                method="post"
                                tone="confirm"
                                icon={RotateCcw}
                                title={t('Restore revision :number?', {
                                    number: String(revision.number),
                                })}
                                message={t('The page goes back to this version. The current one stays in the history.')}
                                confirmLabel={t('Restore')}
                                className={ui.smallButton}
                            >
                                <RotateCcw className="size-3.5" aria-hidden />
                                {t('Restore')}
                            </ConfirmAction>
                        )}
                    </li>
                ))}
            </ol>
        </WikiLayout>
    );
}
