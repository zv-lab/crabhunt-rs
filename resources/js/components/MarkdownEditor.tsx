import {
    Bold,
    Code,
    Heading,
    Italic,
    Link,
    List,
    ListChecks,
    ListOrdered,
    type LucideIcon,
    TextQuote,
} from 'lucide-react';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import { usePeople } from '../lib/mentions';
import Markdown from './Markdown';
import UserList from './UserList';

interface Props {
    name: string;
    defaultValue?: string;
    placeholder?: string;
    required?: boolean;
    autoFocus?: boolean;
    /** Names the text box when no visible label points at it. */
    label?: string;
    id?: string;
    invalid?: boolean;
    /** Height of the writing area, as a Tailwind class. */
    minHeight?: string;
}

type Edit = { wrap: [string, string]; fallback: string } | { prefix: (index: number) => string };

/** An `@` being typed: where it starts, what follows it, and where on screen to show the people. */
interface Mention {
    start: number;
    query: string;
    /** The bottom of the caret's line, where the list hangs from. */
    top: number;
    left: number;
    /** The height of a line, to lift the list above the caret when there is no room below. */
    line: number;
}

/** Room the list needs below the caret before it opens upward instead. */
const LIST_ROOM = 360;

/** How many people the `@` list shows at once. */
const SUGGESTED = 6;

/** What follows an `@` that may still become a name: a word, or two with a space between. */
const typingMention = /(?:^|[^\p{L}\p{N}_@])@([\p{L}\p{N}._'-]*(?: [\p{L}\p{N}._'-]*)?)$/u;

/** Where a character of a text box sits on screen, found by laying the text out again in a hidden copy. */
function caretPoint(box: HTMLTextAreaElement, index: number) {
    const style = getComputedStyle(box);
    const copy = document.createElement('div');
    for (const property of [
        'boxSizing',
        'width',
        'paddingTop',
        'paddingRight',
        'paddingBottom',
        'paddingLeft',
        'borderTopWidth',
        'borderRightWidth',
        'borderBottomWidth',
        'borderLeftWidth',
        'fontFamily',
        'fontSize',
        'fontWeight',
        'fontStyle',
        'letterSpacing',
        'lineHeight',
        'wordSpacing',
        'tabSize',
    ] as const) {
        copy.style[property] = style[property];
    }
    Object.assign(copy.style, {
        position: 'absolute',
        visibility: 'hidden',
        whiteSpace: 'pre-wrap',
        overflowWrap: 'break-word',
    });
    copy.textContent = box.value.slice(0, index);
    const marker = document.createElement('span');
    marker.textContent = '\u200b';
    copy.append(marker);
    document.body.append(copy);
    const frame = box.getBoundingClientRect();
    const point = {
        top: frame.top + marker.offsetTop - box.scrollTop + parseFloat(style.lineHeight),
        left: Math.min(frame.left + marker.offsetLeft - box.scrollLeft, window.innerWidth - 296),
        line: parseFloat(style.lineHeight),
    };
    copy.remove();

    return point;
}

/**
 * A text box with GitHub's markdown tools: write or preview, a toolbar and its shortcuts, and lists
 * that carry on when Enter is pressed. It draws no border, so it sits inside whatever box holds it.
 */
export default function MarkdownEditor({
    name,
    defaultValue = '',
    placeholder,
    required,
    autoFocus,
    label,
    id,
    invalid,
    minHeight = 'min-h-28',
}: Props) {
    const t = useTrans();
    const labels = useLabels();
    const fallbackId = useId();
    const field = useRef<HTMLTextAreaElement>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const people = usePeople();
    const listId = useId();
    const [mention, setMention] = useState<Mention | null>(null);
    const [active, setActive] = useState(0);
    const suggestions = mention
        ? people.filter((person) => person.name.toLowerCase().includes(mention.query.toLowerCase())).slice(0, SUGGESTED)
        : [];
    const suggesting = suggestions.length > 0;

    // The list sits on the page where the caret was, so scrolling would leave it behind.
    useEffect(() => {
        if (!mention) return;
        const close = () => setMention(null);
        window.addEventListener('scroll', close, true);
        window.addEventListener('resize', close);
        return () => {
            window.removeEventListener('scroll', close, true);
            window.removeEventListener('resize', close);
        };
    }, [mention]);

    /** Looks for an `@` right before the caret and lines the list up under it. */
    const findMention = () => {
        const box = field.current;
        const typed =
            box && box.selectionStart === box.selectionEnd && people.length > 0
                ? typingMention.exec(box.value.slice(0, box.selectionStart))
                : null;
        if (!box || !typed) {
            setMention(null);
            return;
        }
        const start = box.selectionStart - typed[1].length - 1;
        if (mention?.start !== start || mention.query !== typed[1]) setActive(0);
        setMention({ start, query: typed[1], ...caretPoint(box, start) });
    };

    /** Replaces the selection the way typing would, so undo still works. */
    const insert = (text: string, select?: [number, number]) => {
        const box = field.current;
        if (!box) return;
        box.focus();
        if (!document.execCommand('insertText', false, text)) {
            box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end');
            box.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (select) box.setSelectionRange(...select);
    };

    const apply = (edit: Edit) => {
        const box = field.current;
        if (!box) return;
        const { value, selectionStart: start, selectionEnd: end } = box;

        if ('wrap' in edit) {
            const [before, after] = edit.wrap;
            const chosen = value.slice(start, end) || edit.fallback;
            insert(`${before}${chosen}${after}`, [start + before.length, start + before.length + chosen.length]);
            return;
        }

        // Prefixes go on every line the selection touches.
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        box.setSelectionRange(lineStart, end);
        const lines = value.slice(lineStart, end).split('\n');
        const text = lines.map((line, index) => edit.prefix(index) + line).join('\n');
        insert(text, [lineStart + text.length, lineStart + text.length]);
    };

    const tools: { label: string; icon: LucideIcon; edit: Edit; key?: string; gap?: boolean }[] = [
        { label: t('Heading'), icon: Heading, edit: { prefix: () => '### ' } },
        { label: t('Bold'), icon: Bold, edit: { wrap: ['**', '**'], fallback: t('bold text') }, key: 'b' },
        { label: t('Italic'), icon: Italic, edit: { wrap: ['_', '_'], fallback: t('italic text') }, key: 'i' },
        { label: t('Quote'), icon: TextQuote, edit: { prefix: () => '> ' } },
        { label: t('Code'), icon: Code, edit: { wrap: ['`', '`'], fallback: 'code' }, key: 'e' },
        { label: t('Link'), icon: Link, edit: { wrap: ['[', '](url)'], fallback: t('link text') }, key: 'k' },
        { label: t('Bulleted list'), icon: List, edit: { prefix: () => '- ' }, gap: true },
        { label: t('Numbered list'), icon: ListOrdered, edit: { prefix: (index) => `${index + 1}. ` } },
        { label: t('Task list'), icon: ListChecks, edit: { prefix: () => '- [ ] ' } },
    ];

    const pick = (index: number) => {
        const box = field.current;
        const person = suggestions[index];
        if (!box || !mention || !person) return;
        box.setSelectionRange(mention.start, box.selectionStart);
        insert(`@${person.name} `);
        setMention(null);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (suggesting && !event.nativeEvent.isComposing) {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                const step = event.key === 'ArrowDown' ? 1 : -1;
                setActive((index) => (index + step + suggestions.length) % suggestions.length);
                return;
            }
            if (event.key === 'Enter' || event.key === 'Tab') {
                event.preventDefault();
                pick(active);
                return;
            }
            if (event.key === 'Escape') {
                // Closes the list, not the dialog or form around the editor.
                event.preventDefault();
                event.stopPropagation();
                setMention(null);
                return;
            }
        }

        if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey) {
            if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
                return;
            }
            const tool = tools.find(({ key }) => key === event.key.toLowerCase());
            if (tool) {
                event.preventDefault();
                apply(tool.edit);
            }
            return;
        }

        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
        const box = event.currentTarget;
        if (box.selectionStart !== box.selectionEnd) return;

        // Enter on a list item starts the next one; on an empty item it ends the list.
        const lineStart = box.value.lastIndexOf('\n', box.selectionStart - 1) + 1;
        const line = box.value.slice(lineStart, box.selectionStart);
        const item = /^(\s*)([-*+] \[[ xX]\] |[-*+] |(\d+)\. |> )(.*)$/.exec(line);
        if (!item) return;

        event.preventDefault();
        const [, indent, marker, number, rest] = item;
        if (rest.trim() === '') {
            box.setSelectionRange(lineStart, box.selectionStart);
            insert('');
            return;
        }
        const next = number ? `${Number(number) + 1}. ` : marker.replace(/\[[xX]\]/, '[ ]');
        insert(`\n${indent}${next}`);
    };

    const tab = (active: boolean) =>
        `relative h-10 cursor-pointer px-3 text-sm transition ${
            active
                ? 'font-medium text-neutral-950 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand-600'
                : 'text-neutral-500 hover:text-neutral-900'
        }`;

    return (
        <div className="flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50/70 px-1.5">
                <div role="tablist" aria-label={t('Editor mode')} className="flex">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={preview === null}
                        onClick={() => {
                            setPreview(null);
                            requestAnimationFrame(() => field.current?.focus());
                        }}
                        className={tab(preview === null)}
                    >
                        {t('Write')}
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={preview !== null}
                        onClick={() => setPreview(field.current?.value ?? '')}
                        className={tab(preview !== null)}
                    >
                        {t('Preview')}
                    </button>
                </div>

                {preview === null && (
                    <div
                        role="toolbar"
                        aria-label={t('Formatting')}
                        className="flex min-w-0 items-center overflow-x-auto [scrollbar-width:none]"
                    >
                        {tools.map(({ label, icon: Icon, edit, key, gap }) => (
                            <span key={label} className="flex shrink-0 items-center">
                                {gap && <span aria-hidden className="mx-1 h-4 w-px bg-neutral-200" />}
                                <button
                                    type="button"
                                    title={key ? `${label} (Ctrl+${key.toUpperCase()})` : label}
                                    aria-label={label}
                                    onClick={() => apply(edit)}
                                    className="grid size-8 cursor-pointer place-items-center rounded-md text-neutral-500 transition hover:bg-neutral-200/60 hover:text-neutral-900"
                                >
                                    <Icon className="size-4" aria-hidden />
                                </button>
                            </span>
                        ))}
                    </div>
                )}
            </div>

            <textarea
                ref={field}
                id={id ?? fallbackId}
                name={name}
                defaultValue={defaultValue}
                placeholder={placeholder}
                required={required}
                autoFocus={autoFocus}
                aria-label={label}
                aria-invalid={invalid || undefined}
                aria-autocomplete={people.length > 0 ? 'list' : undefined}
                aria-controls={suggesting ? listId : undefined}
                aria-activedescendant={suggesting ? `${listId}-${active}` : undefined}
                onKeyDown={onKeyDown}
                onInput={findMention}
                onSelect={findMention}
                onBlur={() => setMention(null)}
                onInvalid={() => setPreview(null)}
                hidden={preview !== null}
                className={`block w-full resize-y bg-transparent px-4 py-3 text-[15px] leading-relaxed text-neutral-900 outline-none [field-sizing:content] placeholder:text-neutral-400 ${minHeight}`}
            />

            {suggesting && mention && preview === null && (
                <UserList
                    id={listId}
                    label={t('People to mention')}
                    users={suggestions.map((person) => ({
                        key: person.id,
                        name: person.name,
                        detail: labels.role(person.role),
                    }))}
                    active={active}
                    onActive={setActive}
                    onPick={pick}
                    footer={t('↑↓ to move, Enter to mention')}
                    className="fixed w-72"
                    style={
                        window.innerHeight - mention.top < LIST_ROOM && mention.top > window.innerHeight / 2
                            ? { bottom: window.innerHeight - mention.top + mention.line + 4, left: mention.left }
                            : { top: mention.top + 4, left: mention.left }
                    }
                />
            )}

            {preview !== null && (
                <div className={`px-4 py-3 ${minHeight}`}>
                    {preview.trim() ? (
                        <Markdown text={preview} />
                    ) : (
                        <p className="text-sm text-neutral-400">{t('Nothing to preview.')}</p>
                    )}
                </div>
            )}
        </div>
    );
}
