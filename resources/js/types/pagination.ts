export interface PageLink {
    url: string | null;
    label: string;
    page?: number;
    active: boolean;
}

/** A page of results, as the server's paginator sends it. */
export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    from: number | null;
    to: number | null;
    total: number;
    links: PageLink[];
    prev_page_url: string | null;
    next_page_url: string | null;
}
