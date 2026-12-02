import { Link } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import WikiLayout from '../../components/WikiLayout';
import { useTrans } from '../../lib/i18n';
import type { Person } from '../../lib/mentions';
import { ui } from '../../lib/ui';
import { wikiUrl } from '../../lib/wiki';
import type { Project } from '../../types/project';
import type { PageLink, SearchResult } from '../../types/wiki';

interface Props {
    project: Project;
    manages: boolean;
    pages: PageLink[];
    people: Person[];
    filters: { q: string };
    results: SearchResult[];
}

export default function Search({ project, manages, pages, people, filters, results }: Props) {
    const t = useTrans();
    const searched = filters.q.trim() !== '';

    return (
        <WikiLayout
            project={project}
            manages={manages}
            pages={pages}
            people={people}
            title={t('Search the wiki')}
            query={filters.q}
            crumbs={[{ label: t('Search') }]}
            intro={
                searched && (
                    <p className="text-[15px] text-neutral-600">
                        {t('Pages that mention “:query”', { query: filters.q })}
                    </p>
                )
            }
        >
            {!searched || results.length === 0 ? (
                <div className={`${ui.card} px-6 py-12 text-center text-[15px] text-neutral-500`}>
                    {searched
                        ? t('No page mentions that. Try other words.')
                        : t('Type in the search box to find pages by their title or text.')}
                </div>
            ) : (
                <ul className={`${ui.card} divide-y divide-neutral-100`}>
                    {results.map((result) => (
                        <li key={result.slug}>
                            <Link
                                href={wikiUrl(project.key, result.slug)}
                                className="flex gap-3 px-5 py-4 transition hover:bg-neutral-50"
                            >
                                <FileText className="mt-0.5 size-4 shrink-0 text-neutral-400" aria-hidden />
                                <span className="flex min-w-0 flex-col gap-1">
                                    <span className="font-medium text-neutral-950">{result.title}</span>
                                    <span className="text-sm break-words text-neutral-600">{result.excerpt}</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </WikiLayout>
    );
}
