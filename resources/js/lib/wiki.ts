import { createContext, useContext } from 'react';
import type { PageLink } from '../types/wiki';

/** What links in a project's text can point to: its wiki pages, and the files of the page being read. */
export interface Wiki {
    /** The key of the project the text belongs to. */
    project: string;
    pages: PageLink[];
    /** Files a page's text may show by name, as in `![Diagram](flow.png)`. */
    files?: { name: string; url: string }[];
}

/** The page a project's wiki opens on. */
export const HOME = 'home';

const WikiContext = createContext<Wiki | null>(null);

/** Hands a project's pages to every markdown block under it, so `[[name]]` and `#12` become links. */
export const WikiProvider = WikiContext.Provider;

export const useWiki = () => useContext(WikiContext);

export const wikiUrl = (project: string, slug = '') => `/projects/${project}/wiki${slug ? `/${slug}` : ''}`;

/** Where a link to a page that doesn't exist yet goes: the form that creates it, with its name filled in. */
export const missingPageUrl = (project: string, slug: string) =>
    `${wikiUrl(project, 'create')}?slug=${encodeURIComponent(slug)}`;

export const isMissingPageUrl = (href: string) => /^\/projects\/[^/]+\/wiki\/create\?/.test(href);

/** Turns a title into a page name: `Release checklist` becomes `release-checklist`. */
export const slugify = (text: string) =>
    text
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 100);

interface MdNode {
    type: string;
    value?: string;
    url?: string;
    title?: string | null;
    children?: MdNode[];
}

/**
 * `[[name]]` links a page of the project, `[[name|text]]` names the link, and `[[/KEY/name]]` reaches
 * another project's page. `#12` links the project's issue 12.
 */
const pattern = /\[\[(\/([A-Za-z0-9]+)\/)?([a-z0-9-]+)(?:\|([^\]]+))?\]\]|(^|[^\w&#/])#(\d+)\b/g;

/** A remark plugin that turns wiki links and issue numbers into ordinary links, for the given project. */
export function remarkWiki(wiki: Wiki) {
    const titles = new Map(wiki.pages.map((page) => [page.slug, page.title]));

    const link = (url: string, text: string, title?: string): MdNode => ({
        type: 'link',
        url,
        title: title ?? null,
        children: [{ type: 'text', value: text }],
    });

    const split = (text: string): MdNode[] => {
        const nodes: MdNode[] = [];
        let last = 0;
        for (const match of text.matchAll(pattern)) {
            const [whole, , other, slug, label, before, issue] = match;
            const at = (match.index ?? 0) + (before?.length ?? 0);
            if (at > last) nodes.push({ type: 'text', value: text.slice(last, at) });

            if (issue) {
                nodes.push(link(`/projects/${wiki.project}/issues/${issue}`, `#${issue}`));
            } else if (other && other.toUpperCase() !== wiki.project) {
                nodes.push(link(wikiUrl(other.toUpperCase(), slug), label ?? `${other.toUpperCase()}/${slug}`));
            } else {
                const title = titles.get(slug);
                nodes.push(
                    title === undefined
                        ? link(missingPageUrl(wiki.project, slug), label ?? slug)
                        : link(wikiUrl(wiki.project, slug), label ?? title),
                );
            }
            last = (match.index ?? 0) + whole.length;
        }
        if (last < text.length) nodes.push({ type: 'text', value: text.slice(last) });

        return nodes;
    };

    const walk = (node: MdNode) => {
        if (!node.children || node.type === 'link' || node.type === 'linkReference') return;
        node.children = node.children.flatMap((child) => {
            if (child.type === 'text' && (child.value?.includes('[[') || child.value?.includes('#'))) {
                return split(child.value);
            }
            walk(child);
            return [child];
        });
    };

    return () => (tree: MdNode) => walk(tree);
}

/** The address of a file the text names on its own, as in `![Diagram](flow.png)`, or the address as written. */
export function fileUrl(wiki: Wiki | null, src: string) {
    if (!wiki?.files || /^(?:[a-z]+:|\/|#)/i.test(src)) return src;
    const name = decodeURIComponent(src);

    return wiki.files.find((file) => file.name === name)?.url ?? src;
}
