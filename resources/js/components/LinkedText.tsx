import { ArrowUpRight, Link2 } from 'lucide-react';
import { type Service, genericGit, serviceFor, shortName } from '../lib/vcs';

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

/** An address as a link, or nothing when it isn't one. */
export function toLink(match: string): FoundLink | null {
    const raw = trimmed(match);
    try {
        const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
        const text = `${url.host}${url.pathname}${url.search}`.replace(/^www\./, '').replace(/\/$/, '');

        return { href: url.href, text, host: url.host.replace(/^www\./, '') };
    } catch {
        return null;
    }
}

/** The code host a repository address points to, or none for an empty or broken address. */
export function repositoryService(address: string | null | undefined): Service | null {
    const host = address ? toLink(address)?.host : undefined;

    return host ? (serviceFor(host) ?? genericGit) : null;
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

/** A code host's mark in its brand color, or a plain link icon for other sites. */
export function ServiceIcon({ service, className = 'size-4' }: { service: Service | null; className?: string }) {
    if (!service) return <Link2 className={`${className} shrink-0 text-neutral-500`} aria-hidden />;

    return (
        <svg viewBox="0 0 24 24" fill={`#${service.icon.hex}`} aria-hidden className={`${className} shrink-0`}>
            <path d={service.icon.path} />
        </svg>
    );
}

/** A link as a chip, with the code host's mark when it is one; `repository` marks any other host as Git. */
export function LinkChip({ link, repository = false }: { link: FoundLink; repository?: boolean }) {
    const url = new URL(link.href);
    const known = serviceFor(link.host);
    const service = known ?? (repository ? genericGit : null);

    return (
        <a
            href={link.href}
            target="_blank"
            rel="noreferrer noopener"
            title={service ? `${service.name} · ${link.text}` : link.text}
            className="group inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-neutral-200 bg-white pr-3 pl-2.5 text-[13px] font-medium text-neutral-700 shadow-xs transition hover:border-neutral-300 hover:text-neutral-950"
        >
            <ServiceIcon service={service} />
            <span className="truncate">{known ? shortName(link.host, url.pathname) : link.text}</span>
            <ArrowUpRight
                className="size-3.5 shrink-0 text-neutral-400 transition group-hover:text-neutral-700"
                aria-hidden
            />
        </a>
    );
}
