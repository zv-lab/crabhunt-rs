import { Link } from '@inertiajs/react';
import { MoreHorizontal } from 'lucide-react';
import type { DragEvent } from 'react';
import { useTrans } from '../lib/i18n';
import { useLabels } from '../lib/labels';
import { usePopover } from '../lib/popover';
import { useMoveActions } from '../lib/workflow';
import type { IssueSummary, Status } from '../types/issue';
import Avatar from './Avatar';
import { CategoryIcon, PriorityIcon, SeverityDot } from './IssueBadges';

export interface Card extends IssueSummary {
    /** The columns the viewer may move this card to. */
    moves: Status[];
}

interface Props {
    card: Card;
    projectKey: string;
    /** While the card's move is on its way to the server. */
    moving: boolean;
    onMove: (to: Status) => void;
    onDragStart: (event: DragEvent) => void;
    onDragEnd: () => void;
}

/** An issue on the board: picked up and dropped on another column, or moved from its menu. */
export default function BoardCard({ card, projectKey, moving, onMove, onDragStart, onDragEnd }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const action = useMoveActions();
    const { open, setOpen, close, root, trigger, panel, id, placement, onTriggerKeyDown, onPanelKeyDown } =
        usePopover();
    const movable = card.moves.length > 0;

    return (
        <article
            draggable={movable && !moving}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            aria-busy={moving}
            className={`group relative rounded-xl border border-neutral-200 bg-white p-3.5 shadow-xs transition hover:border-brand-200 hover:shadow-md hover:shadow-brand-900/5 ${
                movable ? 'cursor-grab active:cursor-grabbing' : ''
            } ${moving ? 'pointer-events-none opacity-50' : ''}`}
        >
            <div className="flex items-center gap-2">
                <CategoryIcon category={card.category} />
                <span className="font-mono text-xs font-medium text-neutral-500">{card.reference}</span>
                <span className="sr-only">{labels.category(card.category)}</span>

                {movable && (
                    <div ref={root} className="relative z-10 ml-auto">
                        <button
                            ref={trigger}
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={open}
                            aria-controls={open ? id : undefined}
                            aria-label={t('Move :issue', { issue: card.reference })}
                            onClick={() => setOpen((open) => !open)}
                            onKeyDown={onTriggerKeyDown}
                            className={`-my-1 grid size-7 cursor-pointer place-items-center rounded-md text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 focus-visible:opacity-100 ${
                                open ? 'bg-neutral-100 text-neutral-700' : 'sm:opacity-0 sm:group-hover:opacity-100'
                            }`}
                        >
                            <MoreHorizontal className="size-4" aria-hidden />
                        </button>

                        {open && (
                            <div
                                ref={panel}
                                id={id}
                                role="menu"
                                aria-label={t('Move :issue', { issue: card.reference })}
                                onKeyDown={onPanelKeyDown}
                                className={`absolute right-0 z-30 w-56 animate-menu-in rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg shadow-neutral-950/10 motion-reduce:animate-none ${placement}`}
                            >
                                {card.moves.map((to) => {
                                    const { label, icon: Icon } = action(card.status, to);

                                    return (
                                        <button
                                            key={to}
                                            type="button"
                                            role="menuitem"
                                            tabIndex={-1}
                                            onClick={() => {
                                                close(false);
                                                onMove(to);
                                            }}
                                            className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 outline-none transition hover:bg-neutral-100 hover:text-neutral-950 focus-visible:bg-neutral-100 focus-visible:text-neutral-950"
                                        >
                                            <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                                            <span className="flex-1">{label}</span>
                                            <span className="text-xs text-neutral-400">{labels.status(to)}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <Link
                href={`/projects/${projectKey}/issues/${card.number}`}
                draggable={false}
                className="mt-2 line-clamp-3 text-sm leading-snug font-medium text-neutral-950 outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-brand-500 hover:text-brand-700"
            >
                {card.title}
            </Link>

            <div className="mt-3 flex items-center gap-2 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1" title={labels.priority(card.priority)}>
                    <PriorityIcon priority={card.priority} />
                    {labels.priority(card.priority)}
                </span>
                <span className="inline-flex items-center" title={labels.severity(card.severity)}>
                    <SeverityDot severity={card.severity} />
                    <span className="sr-only">{labels.severity(card.severity)}</span>
                </span>
                <span className="ml-auto">
                    {card.assignee ? (
                        <span title={card.assignee}>
                            <Avatar name={card.assignee} size="xs" />
                        </span>
                    ) : (
                        <span className="text-neutral-400">{t('Unassigned')}</span>
                    )}
                </span>
            </div>
        </article>
    );
}
