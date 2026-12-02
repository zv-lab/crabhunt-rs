import { Link } from '@inertiajs/react';
import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import { useMemo } from 'react';
import remarkGfm from 'remark-gfm';
import { useTrans } from '../lib/i18n';
import { isMentionHref, personAt, remarkMentions, usePeople } from '../lib/mentions';
import { fileUrl, isMissingPageUrl, remarkWiki, useWiki } from '../lib/wiki';
import { ui } from '../lib/ui';
import { serviceFor, shortName } from '../lib/vcs';
import Checkbox from './Checkbox';
import MentionCard from './MentionCard';
import { toLink } from './LinkedText';

/** A bare address shows the way GitHub does, `owner/repo#12`, when it points at a code host. */
function linkText(href: string, children: React.ReactNode) {
    if (typeof children !== 'string' || children !== href) return children;
    const link = toLink(href);
    if (!link || !serviceFor(link.host)) return link?.text ?? children;

    return shortName(link.host, new URL(link.href).pathname);
}

function Anchor({ href = '', children }: { href?: string; children?: React.ReactNode }) {
    const people = usePeople();
    const t = useTrans();

    // Pages and issues of the app open in place; a page that doesn't exist yet shows struck through.
    // `//host` and `/\host` point at other sites, so they stay external links.
    if (/^\/(?![/\\])/.test(href)) {
        const missing = isMissingPageUrl(href);
        return (
            <Link
                href={href}
                title={missing ? t('This page does not exist yet') : undefined}
                className={
                    missing
                        ? 'font-medium break-words text-neutral-500 line-through decoration-neutral-400 transition hover:text-brand-700'
                        : ui.link
                }
            >
                {children}
            </Link>
        );
    }

    if (!isMentionHref(href)) {
        return (
            <a href={href} target="_blank" rel="noreferrer noopener" className={ui.link}>
                {linkText(href, children)}
            </a>
        );
    }

    const person = personAt(people, href);
    return person ? (
        <MentionCard person={person}>{children}</MentionCard>
    ) : (
        <span className="font-medium">{children}</span>
    );
}

const components: Components = {
    a: ({ href, children }) => <Anchor href={href}>{children}</Anchor>,
    h1: ({ children }) => (
        <h1 className="mt-6 mb-3 border-b border-neutral-200 pb-2 text-2xl font-semibold">{children}</h1>
    ),
    h2: ({ children }) => (
        <h2 className="mt-6 mb-3 border-b border-neutral-200 pb-1.5 text-xl font-semibold">{children}</h2>
    ),
    h3: ({ children }) => <h3 className="mt-5 mb-2 text-lg font-semibold">{children}</h3>,
    h4: ({ children }) => <h4 className="mt-4 mb-2 font-semibold">{children}</h4>,
    h5: ({ children }) => <h5 className="mt-4 mb-2 text-sm font-semibold">{children}</h5>,
    h6: ({ children }) => <h6 className="mt-4 mb-2 text-sm font-semibold text-neutral-600">{children}</h6>,
    p: ({ children }) => <p className="my-3">{children}</p>,
    ul: ({ children, className }) => (
        <ul className={`my-3 pl-6 ${className?.includes('contains-task-list') ? 'list-none pl-1' : 'list-disc'}`}>
            {children}
        </ul>
    ),
    ol: ({ children }) => <ol className="my-3 list-decimal pl-6">{children}</ol>,
    li: ({ children, className }) => (
        <li className={`my-1 ${className?.includes('task-list-item') ? 'flex items-start gap-2' : ''}`}>{children}</li>
    ),
    // Task boxes only show progress; ticking one happens by editing the text.
    input: ({ checked }) => (
        <Checkbox checked={Boolean(checked)} readOnly tabIndex={-1} className="pointer-events-none mt-1" />
    ),
    blockquote: ({ children }) => (
        <blockquote className="my-3 border-l-4 border-neutral-200 pl-4 text-neutral-600">{children}</blockquote>
    ),
    hr: () => <hr className="my-6 border-neutral-200" />,
    pre: ({ children }) => (
        <pre className="my-3 overflow-x-auto rounded-lg bg-neutral-50 p-4 text-[13px] leading-relaxed ring-1 ring-neutral-200 [&_code]:bg-transparent [&_code]:p-0 [&_code]:ring-0">
            {children}
        </pre>
    ),
    code: ({ children }) => (
        <code className="rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-[0.875em] ring-1 ring-neutral-200/70">
            {children}
        </code>
    ),
    table: ({ children }) => (
        <div className="my-3 overflow-x-auto">
            <table className="w-full border-collapse text-sm">{children}</table>
        </div>
    ),
    th: ({ children, style }) => (
        <th style={style} className="border border-neutral-200 bg-neutral-50 px-3 py-2 text-left font-semibold">
            {children}
        </th>
    ),
    td: ({ children, style }) => (
        <td style={style} className="border border-neutral-200 px-3 py-2">
            {children}
        </td>
    ),
    img: ({ src, alt }) => <Image src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} />,
};

/** An image, which may name one of the page's files instead of giving an address. */
function Image({ src, alt }: { src?: string; alt: string }) {
    const wiki = useWiki();

    return <img src={src && fileUrl(wiki, src)} alt={alt} className="my-2 max-w-full rounded-lg" />;
}

/**
 * Markdown as GitHub writes it: headings, lists, task lists, tables, code and bare links, plus
 * `@Full Name` mentions of the project's members and, inside a project, `[[page]]` and `#12` links.
 * Raw HTML in the text is shown as text, never run.
 */
export default function Markdown({ text, className = '' }: { text: string; className?: string }) {
    const people = usePeople();
    const wiki = useWiki();
    const plugins = useMemo(
        () => [remarkGfm, remarkMentions(people), ...(wiki ? [remarkWiki(wiki)] : [])],
        [people, wiki],
    );

    return (
        <div
            className={`text-[15px] leading-relaxed break-words text-neutral-800 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 ${className}`}
        >
            <ReactMarkdown remarkPlugins={plugins} components={components}>
                {text}
            </ReactMarkdown>
        </div>
    );
}
