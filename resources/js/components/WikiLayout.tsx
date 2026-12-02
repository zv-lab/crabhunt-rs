import { Form, Link } from '@inertiajs/react';
import { FileText, House, Plus, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLayout from '../layouts/AppLayout';
import { useTrans } from '../lib/i18n';
import { type Person, PeopleProvider } from '../lib/mentions';
import { useProjectTabs } from '../lib/projects';
import { ui } from '../lib/ui';
import { HOME, type Wiki, WikiProvider, wikiUrl } from '../lib/wiki';
import type { Project } from '../types/project';
import type { PageLink } from '../types/wiki';
import KeyBadge from './KeyBadge';
import PageHeader from './PageHeader';

interface Props {
    project: Project;
    manages: boolean;
    pages: PageLink[];
    people?: Person[];
    /** Files the text on this screen may show by name. */
    files?: Wiki['files'];
    title: string;
    /** The page open in the list, if any. */
    current?: string;
    /** The search typed so far, kept in the box. */
    query?: string;
    canCreate?: boolean;
    /** Crumbs after the wiki's own. */
    crumbs?: { label: string; href?: string }[];
    eyebrow?: ReactNode;
    actions?: ReactNode;
    intro?: ReactNode;
    children: ReactNode;
}

/** A wiki screen: the project's tabs, the list of pages with a search box, and the content beside them. */
export default function WikiLayout({
    project,
    manages,
    pages,
    people = [],
    files,
    title,
    current,
    query = '',
    canCreate = false,
    crumbs = [],
    eyebrow,
    actions,
    intro,
    children,
}: Props) {
    const t = useTrans();
    const tabs = useProjectTabs(project, manages, 'wiki');

    return (
        <PeopleProvider value={people}>
            <WikiProvider value={{ project: project.key, pages, files }}>
                <AppLayout
                    title={title}
                    breadcrumbs={[
                        { label: t('Projects'), href: '/projects' },
                        { label: project.key, href: `/projects/${project.key}` },
                        { label: t('Wiki'), href: wikiUrl(project.key) },
                        ...crumbs,
                    ]}
                >
                    <PageHeader
                        tabs={tabs}
                        title={title}
                        eyebrow={eyebrow ?? <KeyBadge>{project.key}</KeyBadge>}
                        actions={actions}
                    >
                        {intro}
                    </PageHeader>

                    <div className="grid items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:px-10 print:block print:p-0">
                        {/* On small screens the page comes first and the list of pages follows it. */}
                        <aside className="order-last flex flex-col gap-4 lg:sticky lg:top-24 lg:order-none print:hidden">
                            <Form action={`${wikiUrl(project.key)}/search`} method="get" className="relative">
                                <Search
                                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                                    aria-hidden
                                />
                                <input
                                    type="search"
                                    name="q"
                                    defaultValue={query}
                                    maxLength={100}
                                    aria-label={t('Search the wiki')}
                                    placeholder={t('Search the wiki')}
                                    className={`${ui.input} h-10 pl-9 text-sm`}
                                />
                            </Form>

                            <nav aria-label={t('Pages')} className={`${ui.card} p-2`}>
                                <div className="flex items-center justify-between px-2 pt-1 pb-2">
                                    <h2 className="text-sm font-semibold text-neutral-950">
                                        {t('Pages')}
                                        <span className="ml-1.5 font-normal text-neutral-400 tabular-nums">
                                            {pages.length}
                                        </span>
                                    </h2>
                                    {canCreate && (
                                        <Link
                                            href={`${wikiUrl(project.key)}/create`}
                                            aria-label={t('New page')}
                                            title={t('New page')}
                                            className="grid size-7 place-items-center rounded-md text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-950"
                                        >
                                            <Plus className="size-4" aria-hidden />
                                        </Link>
                                    )}
                                </div>
                                {pages.length === 0 ? (
                                    <p className="px-2 pb-2 text-sm text-neutral-500">{t('No pages yet.')}</p>
                                ) : (
                                    <ul className="flex max-h-[60vh] flex-col gap-0.5 overflow-y-auto">
                                        {pages.map((page) => {
                                            const Icon = page.slug === HOME ? House : FileText;
                                            const active = page.slug === current;
                                            return (
                                                <li key={page.slug}>
                                                    <Link
                                                        href={wikiUrl(project.key, page.slug)}
                                                        aria-current={active ? 'page' : undefined}
                                                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                                                            active
                                                                ? 'bg-brand-50 font-medium text-brand-800'
                                                                : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950'
                                                        }`}
                                                    >
                                                        <Icon
                                                            className={`size-4 shrink-0 ${active ? 'text-brand-600' : 'text-neutral-400'}`}
                                                            aria-hidden
                                                        />
                                                        <span className="truncate">{page.title}</span>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                )}
                            </nav>
                        </aside>

                        <div className="min-w-0">{children}</div>
                    </div>
                </AppLayout>
            </WikiProvider>
        </PeopleProvider>
    );
}
