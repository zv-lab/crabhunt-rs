/** A page as the wiki's page list and links know it. */
export interface PageLink {
    slug: string;
    title: string;
}

export interface WikiPageDetail extends PageLink {
    body: string;
    /** Who saved the current version; null once they are deleted. */
    editor: string | null;
    revisions: number;
    created_at: string;
    updated_at: string;
}

export interface Revision {
    number: number;
    title: string;
    summary: string | null;
    /** The revision this one brought back, when it is a restore. */
    restored_from: number | null;
    author: string | null;
    created_at: string;
}

export interface SearchResult extends PageLink {
    excerpt: string;
}

/** A project a page can move to. */
export interface Destination {
    key: string;
    name: string;
}
