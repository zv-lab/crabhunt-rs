import { Link, usePage } from '@inertiajs/react';
import { ArrowRightLeft, BookOpen, History, Pencil, Printer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import AttachmentList from '../../components/AttachmentList';
import ConfirmAction from '../../components/ConfirmAction';
import CopyButton from '../../components/CopyButton';
import KeyBadge from '../../components/KeyBadge';
import Markdown from '../../components/Markdown';
import Select from '../../components/Select';
import WikiLayout from '../../components/WikiLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import type { Person } from '../../lib/mentions';
import { useSentence } from '../../lib/sentence';
import { ui } from '../../lib/ui';
import { HOME, missingPageUrl, wikiUrl } from '../../lib/wiki';
import type { AttachmentFile } from '../../types/attachment';
import type { Project } from '../../types/project';
import type { Destination, PageLink, WikiPageDetail } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    pages: PageLink[];
    people: Person[];
    /** The page to read; null on a wiki that has no home page yet. */
    page: WikiPageDetail | null;
    files: AttachmentFile[];
    /** Other projects the viewer manages, where the page can move. */
    destinations: Destination[];
    can: { create: boolean; update: boolean; delete: boolean };
}

export default function Show({ project, manages, pages, people, page, files, destinations, can }: Props) {
    const t = useTrans();

    if (!page) {
        return (
            <WikiLayout project={project} manages={manages} pages={pages} title={t('Wiki')} canCreate={can.create}>
                <div className={`${ui.card} flex flex-col items-center gap-4 px-6 py-16 text-center`}>
                    <span className="grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                        <BookOpen className="size-6" aria-hidden />
                    </span>
                    <div className="flex max-w-md flex-col gap-1.5">
                        <h2 className="text-lg font-semibold text-neutral-950">{t('Start the wiki')}</h2>
                        <p className="text-[15px] text-neutral-600">
                            {can.create
                                ? t(
                                      'Write down how the project works: processes, checklists and decisions. The home page is where everyone starts.',
                                  )
                                : t('This project has no home page yet. Developers and managers can start it.')}
                        </p>
                    </div>
                    {can.create && (
                        <Link href={missingPageUrl(project.key, HOME)} className={ui.primaryButton}>
                            {t('Create the home page')}
                        </Link>
                    )}
                </div>
            </WikiLayout>
        );
    }

    return (
        <PageView
            project={project}
            manages={manages}
            pages={pages}
            people={people}
            page={page}
            files={files}
            destinations={destinations}
            can={can}
        />
    );
}

function PageView({
    project,
    manages,
    pages,
    people,
    page,
    files,
    destinations,
    can,
}: Props & { page: WikiPageDetail }) {
    const t = useTrans();
    const { full, ago } = useDates();
    const sentence = useSentence();
    const url = wikiUrl(project.key, page.slug);
    const moveError = usePage().props.errors?.project;
    const [destination, setDestination] = useState(destinations[0]?.key ?? '');

    const edited = (
        <time dateTime={page.updated_at} title={full(page.updated_at)}>
            {ago(page.updated_at)}
        </time>
    );

    return (
        <WikiLayout
            project={project}
            manages={manages}
            pages={pages}
            people={people}
            files={files}
            title={page.title}
            current={page.slug}
            canCreate={can.create}
            crumbs={[{ label: page.title }]}
            eyebrow={
                <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                        <KeyBadge>{`${project.key}/${page.slug}`}</KeyBadge>
                        <CopyButton text={`${window.location.origin}${url}`} label={t('Copy link')} />
                    </span>
                    <span>
                        {page.editor ? sentence(':name edited this page', page.editor) : t('Edited')} · {edited}
                    </span>
                </p>
            }
            actions={
                <>
                    <button
                        type="button"
                        onClick={() => window.print()}
                        aria-label={t('Print')}
                        title={t('Print')}
                        className={ui.iconButton}
                    >
                        <Printer className="size-[18px]" strokeWidth={1.75} aria-hidden />
                    </button>
                    <Link
                        href={`${url}/revisions`}
                        aria-label={t('History')}
                        title={t(':count revisions', { count: String(page.revisions) })}
                        className={ui.iconButton}
                    >
                        <History className="size-[18px]" strokeWidth={1.75} aria-hidden />
                    </Link>
                    {can.delete && destinations.length > 0 && (
                        <ConfirmAction
                            href={`${url}/move`}
                            method="post"
                            data={{ project: destination }}
                            tone="confirm"
                            icon={ArrowRightLeft}
                            label={t('Move page')}
                            title={t('Move :title to another project?', {
                                title: page.title,
                            })}
                            message={
                                <span className="flex flex-col gap-3">
                                    {t(
                                        'Its history and files go with it. Links from this project to it will stop working.',
                                    )}
                                    <Select
                                        label={t('Project')}
                                        value={destination}
                                        onChange={setDestination}
                                        options={destinations.map((option) => ({
                                            value: option.key,
                                            label: option.name,
                                            meta: option.key,
                                        }))}
                                    />
                                </span>
                            }
                            confirmLabel={t('Move page')}
                            className={ui.iconButton}
                        >
                            <ArrowRightLeft className="size-[18px]" strokeWidth={1.75} aria-hidden />
                        </ConfirmAction>
                    )}
                    {can.delete && (
                        <ConfirmAction
                            href={url}
                            label={t('Delete page')}
                            title={t('Delete :title?', { title: page.title })}
                            message={t('Its history and files go with it, and this cannot be undone.')}
                            confirmLabel={t('Delete page')}
                            className={`${ui.iconButton} hover:border-red-200 hover:text-red-600`}
                        >
                            <Trash2 className="size-[18px]" strokeWidth={1.75} aria-hidden />
                        </ConfirmAction>
                    )}
                    {can.update && (
                        <Link href={`${url}/edit`} className={ui.outlineButton}>
                            <Pencil className="size-4" aria-hidden />
                            {t('Edit')}
                        </Link>
                    )}
                </>
            }
            intro={moveError && <p className={ui.error}>{moveError}</p>}
        >
            <article className={`${ui.card} min-w-0 overflow-hidden print:border-0 print:shadow-none`}>
                <div className="px-6 py-6 lg:px-10 lg:py-8 print:p-0">
                    <Markdown text={page.body} />
                </div>
                {files.length > 0 && (
                    <div className="border-t border-neutral-100 bg-neutral-50/60 px-6 py-5 lg:px-10 print:hidden">
                        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-neutral-950">
                            {t('Files')}
                            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-neutral-600 tabular-nums ring-1 ring-neutral-200">
                                {files.length}
                            </span>
                        </h2>
                        <AttachmentList files={files} />
                    </div>
                )}
            </article>
        </WikiLayout>
    );
}
