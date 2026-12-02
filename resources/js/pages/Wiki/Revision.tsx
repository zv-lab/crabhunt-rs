import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import ConfirmAction from '../../components/ConfirmAction';
import Markdown from '../../components/Markdown';
import WikiLayout from '../../components/WikiLayout';
import { useDates } from '../../lib/dates';
import { diffLines } from '../../lib/diff';
import { useTrans } from '../../lib/i18n';
import type { Person } from '../../lib/mentions';
import { ui } from '../../lib/ui';
import { wikiUrl } from '../../lib/wiki';
import type { Project } from '../../types/project';
import type { PageLink, Revision as RevisionSummary } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    pages: PageLink[];
    people: Person[];
    page: PageLink;
    revision: RevisionSummary & { body: string; is_latest: boolean };
    /** The revision before this one; null for the first. */
    previous: { number: number; title: string; body: string } | null;
    can_restore: boolean;
}

const lineStyles = {
    same: 'text-neutral-600',
    added: 'bg-emerald-50 text-emerald-900',
    removed: 'bg-red-50 text-red-900 line-through decoration-red-300',
};

const marks = { same: ' ', added: '+', removed: '−' };

export default function Revision({ project, manages, pages, people, page, revision, previous, can_restore }: Props) {
    const t = useTrans();
    const { full } = useDates();
    const url = wikiUrl(project.key, page.slug);
    const [view, setView] = useState<'changes' | 'page'>(previous ? 'changes' : 'page');
    const changes = useMemo(() => (previous ? diffLines(previous.body, revision.body) : []), [previous, revision.body]);

    return (
        <WikiLayout
            project={project}
            manages={manages}
            pages={pages}
            people={people}
            title={t('Revision :number of :title', {
                number: String(revision.number),
                title: page.title,
            })}
            current={page.slug}
            crumbs={[
                { label: page.title, href: url },
                { label: t('History'), href: `${url}/revisions` },
                { label: t('Revision :number', { number: String(revision.number) }) },
            ]}
            intro={
                <p className="text-[15px] text-neutral-600">
                    {revision.author ?? t('Deleted user')} ·{' '}
                    <time dateTime={revision.created_at}>{full(revision.created_at)}</time>
                    {revision.summary && ` · ${revision.summary}`}
                </p>
            }
            actions={
                can_restore &&
                !revision.is_latest && (
                    <ConfirmAction
                        href={`${url}/revisions/${revision.number}/restoration`}
                        method="post"
                        tone="confirm"
                        icon={RotateCcw}
                        title={t('Restore revision :number?', { number: String(revision.number) })}
                        message={t('The page goes back to this version. The current one stays in the history.')}
                        confirmLabel={t('Restore')}
                        className={ui.outlineButton}
                    >
                        <RotateCcw className="size-4" aria-hidden />
                        {t('Restore')}
                    </ConfirmAction>
                )
            }
        >
            <section className={`${ui.card} min-w-0 overflow-hidden`}>
                {previous && (
                    <div role="tablist" className="flex gap-1 border-b border-neutral-100 px-3 py-2">
                        {(
                            [
                                [
                                    'changes',
                                    t('Changes since revision :number', {
                                        number: String(previous.number),
                                    }),
                                ],
                                ['page', t('Page')],
                            ] as const
                        ).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                role="tab"
                                aria-selected={view === value}
                                onClick={() => setView(value)}
                                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm transition ${
                                    view === value
                                        ? 'bg-neutral-100 font-medium text-neutral-950'
                                        : 'text-neutral-500 hover:text-neutral-950'
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                )}
                {view === 'page' || !previous ? (
                    <div className="px-6 py-6 lg:px-10 lg:py-8">
                        <h2 className="mb-4 text-xl font-semibold text-neutral-950">{revision.title}</h2>
                        <Markdown text={revision.body} />
                    </div>
                ) : (
                    <div className="overflow-x-auto py-3 font-mono text-[13px] leading-relaxed">
                        {previous.title !== revision.title && (
                            <p className="px-5 pb-3 font-sans text-sm text-neutral-600">
                                {t('Title changed from “:before” to “:after”.', {
                                    before: previous.title,
                                    after: revision.title,
                                })}
                            </p>
                        )}
                        {changes.map((line, index) => (
                            <div key={index} className={`flex gap-3 px-5 whitespace-pre-wrap ${lineStyles[line.kind]}`}>
                                <span aria-hidden className="w-3 shrink-0 select-none text-neutral-400">
                                    {marks[line.kind]}
                                </span>
                                <span className="min-w-0 break-words">{line.text || ' '}</span>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </WikiLayout>
    );
}
