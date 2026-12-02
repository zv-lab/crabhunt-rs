import { ArrowUpRight, Link2 } from 'lucide-react';

/** Full URLs, and bare addresses such as github.com/owner/repo that people paste into text. */
const pattern =
    /(?<![\w@./-])(?:https?:\/\/[^\s<]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|io|dev)(?:\/[^\s<]*)?)/gi;

/** Sentence punctuation right after an address belongs to the sentence. */
const trimmed = (match: string) => match.replace(/[.,;:!?)\]'"]+$/, '');

export interface FoundLink {
    href: string;
    /** The address as people read it: no scheme, no trailing slash. */
    text: string;
    host: string;
}

function toLink(match: string): FoundLink | null {
    const raw = trimmed(match);
    try {
        const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
        const text = `${url.host}${url.pathname}${url.search}`.replace(/^www\./, '').replace(/\/$/, '');

        return { href: url.href, text, host: url.host.replace(/^www\./, '') };
    } catch {
        return null;
    }
}

/** Every address in `text`, each once, in the order they appear. */
export function linksIn(text: string): FoundLink[] {
    const seen = new Set<string>();

    return Array.from(text.matchAll(pattern))
        .map(([match]) => toLink(match))
        .filter((link): link is FoundLink => link !== null && !seen.has(link.href) && Boolean(seen.add(link.href)));
}

/** Plain text with its addresses turned into links that open in a new tab. */
export default function LinkedText({ text }: { text: string }) {
    const parts: (string | FoundLink)[] = [];
    let last = 0;
    for (const match of text.matchAll(pattern)) {
        const link = toLink(match[0]);
        if (!link) continue;
        parts.push(text.slice(last, match.index), link);
        last = match.index + trimmed(match[0]).length;
    }
    parts.push(text.slice(last));

    return (
        <>
            {parts.map((part, index) =>
                typeof part === 'string' ? (
                    part
                ) : (
                    <a
                        key={index}
                        href={part.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="font-medium break-words text-brand-700 underline decoration-brand-200 underline-offset-2 transition hover:decoration-brand-600"
                    >
                        {part.text}
                    </a>
                ),
            )}
        </>
    );
}

function GitHubMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className={className}>
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
        </svg>
    );
}

/** owner/repo for a repository, owner/repo#12 for its pull requests and issues. */
const shortGitHub = (text: string) => text.replace(/^github\.com\//, '').replace(/\/(?:pull|issues)\/(\d+)$/, '#$1');

/** A link as a chip, with the site's mark when it is one people know. */
export function LinkChip({ link }: { link: FoundLink }) {
    const github = link.host === 'github.com';

    return (
        <a
            href={link.href}
            target="_blank"
            rel="noreferrer noopener"
            className="group inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-neutral-200 bg-white pr-3 pl-2.5 text-[13px] font-medium text-neutral-700 shadow-xs transition hover:border-neutral-300 hover:text-neutral-950"
        >
            {github ? (
                <GitHubMark className="size-4 shrink-0 text-neutral-900" />
            ) : (
                <Link2 className="size-4 shrink-0 text-neutral-500" aria-hidden />
            )}
            <span className="truncate">{github ? shortGitHub(link.text) : link.text}</span>
            <ArrowUpRight
                className="size-3.5 shrink-0 text-neutral-400 transition group-hover:text-neutral-700"
                aria-hidden
            />
        </a>
    );
}
