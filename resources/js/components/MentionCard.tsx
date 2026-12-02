import { usePage } from '@inertiajs/react';
import { CircleDot, Mail } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import type { Person } from '../lib/mentions';
import Avatar from './Avatar';

interface Props {
    person: Person;
    children: ReactNode;
}

/** How long the pointer rests on a mention before its card opens, and lingers after it leaves. */
const OPEN_DELAY = 300;
const CLOSE_DELAY = 150;

/**
 * A mention in rendered markdown: a chip that, on hover or focus, opens a card about the person.
 * Mentions of the reader stand out, the way they do in a chat.
 */
export default function MentionCard({ person, children }: Props) {
    const { auth } = usePage().props;
    const t = useTrans();
    const labels = useLabels();
    const cardId = useId();
    const [open, setOpen] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const isYou = auth.user?.id === person.id;

    const later = (next: boolean, delay: number) => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOpen(next), delay);
    };
    useEffect(() => () => clearTimeout(timer.current), []);

    return (
        <span
            className="relative inline-block"
            onMouseEnter={() => later(true, OPEN_DELAY)}
            onMouseLeave={() => later(false, CLOSE_DELAY)}
            onFocus={() => later(true, 0)}
            onBlur={() => later(false, 0)}
            onKeyDown={(event) => {
                if (event.key === 'Escape' && open) {
                    event.stopPropagation();
                    setOpen(false);
                }
            }}
        >
            <span
                tabIndex={0}
                role="button"
                aria-expanded={open}
                aria-describedby={open ? cardId : undefined}
                onClick={() => setOpen((open) => !open)}
                className={`cursor-pointer rounded-md px-1 py-px font-medium ring-1 transition outline-none focus-visible:ring-2 ${
                    isYou
                        ? 'bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100 focus-visible:ring-amber-400'
                        : 'bg-brand-50 text-brand-700 ring-brand-100 hover:bg-brand-100 focus-visible:ring-brand-400'
                }`}
            >
                {children}
            </span>

            {open && (
                <span
                    id={cardId}
                    role="tooltip"
                    className="absolute top-full left-0 z-40 mt-2 block w-72 origin-top-left animate-menu-in rounded-xl border border-neutral-200 bg-white text-left text-sm font-normal whitespace-normal text-neutral-700 shadow-lg shadow-neutral-950/10 motion-reduce:animate-none"
                >
                    <span className="flex items-center gap-3 p-4">
                        <Avatar name={person.name} />
                        <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                                <span className="truncate font-semibold text-neutral-950">{person.name}</span>
                                {isYou && (
                                    <span className="shrink-0 rounded-full bg-amber-50 px-1.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                                        {t('You')}
                                    </span>
                                )}
                            </span>
                            <span className="mt-0.5 block text-xs text-neutral-500">{labels.role(person.role)}</span>
                        </span>
                    </span>
                    <span className="block space-y-2 border-t border-neutral-100 px-4 py-3 text-[13px]">
                        <span className="flex items-center gap-2 text-neutral-600">
                            <Mail className="size-3.5 shrink-0 text-neutral-400" aria-hidden />
                            <span className="truncate">{person.email}</span>
                        </span>
                        <span className="flex items-center gap-2 text-neutral-600">
                            <CircleDot
                                className={`size-3.5 shrink-0 ${person.open_issues > 0 ? 'text-amber-500' : 'text-neutral-400'}`}
                                aria-hidden
                            />
                            {person.open_issues > 0
                                ? t('Open issues assigned: :count', { count: String(person.open_issues) })
                                : t('Nothing assigned right now')}
                        </span>
                    </span>
                </span>
            )}
        </span>
    );
}
