import { Link, router, usePage } from '@inertiajs/react';
import { Plus, RotateCcw } from 'lucide-react';
import { type DragEvent, useRef, useState } from 'react';
import BoardCard, { type Card } from '../../components/BoardCard';
import FilterTabs from '../../components/FilterTabs';
import { statusDots } from '../../components/IssueBadges';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import SearchField from '../../components/SearchField';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useLabels } from '../../lib/labels';
import { useProjectTabs } from '../../lib/projects';
import { useSearchAsYouType } from '../../lib/search';
import { ui } from '../../lib/ui';
import { reopens } from '../../lib/workflow';
import type { Status } from '../../types/issue';
import type { Project } from '../../types/project';

interface Column {
    status: Status;
    total: number;
    cards: Card[];
}

interface Filters {
    mine?: boolean;
    q?: string;
}

interface Props {
    project: Project;
    columns: Column[];
    counts: { all: number; mine: number };
    filters: Filters;
    can: { update: boolean; report: boolean };
}

/** A move waiting for the reason it reopens the issue. */
interface Reopening {
    card: Card;
    to: Status;
}

export default function Board({ project, columns, counts, filters, can }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const { errors } = usePage().props;
    const tabs = useProjectTabs(project, can.update, 'board');
    const [dragging, setDragging] = useState<Card | null>(null);
    const [over, setOver] = useState<Status | null>(null);
    const [moving, setMoving] = useState<number | null>(null);
    const [reopening, setReopening] = useState<Reopening | null>(null);
    const [note, setNote] = useState('');
    const dialog = useRef<HTMLDialogElement>(null);

    const visit = (changes: Filters) => {
        const next = { ...filters, ...changes };
        router.get(
            `/projects/${project.key}/board`,
            { mine: next.mine ? 'true' : undefined, q: next.q?.trim() || undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };
    const [search, setSearch] = useSearchAsYouType(filters.q ?? '', (q) => visit({ q }));

    const send = (card: Card, to: Status, reason?: string) =>
        router.post(
            `/projects/${project.key}/issues/${card.number}/status-changes`,
            { status: to, note: reason ?? '' },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setMoving(card.number),
                onFinish: () => setMoving(null),
                onSuccess: () => {
                    setReopening(null);
                    dialog.current?.close();
                },
            },
        );

    const move = (card: Card, to: Status) => {
        if (!card.moves.includes(to)) return;
        if (reopens(card.status, to)) {
            setNote('');
            setReopening({ card, to });
            dialog.current?.showModal();
            return;
        }
        send(card, to);
    };

    const startDrag = (card: Card) => (event: DragEvent) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', card.reference);
        setDragging(card);
    };
    const endDrag = () => {
        setDragging(null);
        setOver(null);
    };

    const filtered = Boolean(filters.mine) || Boolean(filters.q);

    return (
        <AppLayout
            title={`${project.key} · ${t('Board')}`}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Board') },
            ]}
        >
            <PageHeader
                tabs={tabs}
                title={project.name}
                eyebrow={<KeyBadge>{project.key}</KeyBadge>}
                actions={
                    can.report && (
                        <Link href={`/projects/${project.key}/issues/create`} className={ui.primaryButton}>
                            <Plus className="size-4" aria-hidden />
                            {t('New issue')}
                        </Link>
                    )
                }
            >
                <p className="max-w-3xl text-[15px] text-neutral-600">
                    {t('Drag a card to another column to move the issue along, or use its menu.')}
                </p>
            </PageHeader>

            <div className="flex flex-col gap-5 px-4 py-6 sm:px-6 lg:px-10">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <FilterTabs
                        label={t('Filter issues')}
                        tabs={[
                            { value: 'all', label: t('All'), count: counts.all },
                            { value: 'mine', label: t('Assigned to me'), count: counts.mine },
                        ]}
                        value={filters.mine ? 'mine' : 'all'}
                        onChange={(value) => visit({ mine: value === 'mine' })}
                    />
                    <SearchField
                        value={search}
                        onChange={setSearch}
                        placeholder={t('Search by title or :key-12', { key: project.key })}
                        label={t('Search issues')}
                        className="sm:w-72"
                    />
                </div>

                {errors.status && (
                    <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
                        {errors.status}
                    </p>
                )}

                <div className="-mx-4 grid snap-x snap-mandatory auto-cols-[minmax(17rem,85vw)] grid-flow-col gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:auto-cols-[minmax(17rem,1fr)] sm:px-6 lg:mx-0 lg:grid-flow-row lg:grid-cols-4 lg:overflow-visible lg:px-0">
                    {columns.map((column) => {
                        const target = dragging !== null && dragging.status !== column.status;
                        const allowed = target && dragging.moves.includes(column.status);
                        const hidden = column.total - column.cards.length;

                        return (
                            <section
                                key={column.status}
                                aria-label={labels.status(column.status)}
                                onDragOver={(event) => {
                                    if (!allowed) return;
                                    event.preventDefault();
                                    event.dataTransfer.dropEffect = 'move';
                                    setOver(column.status);
                                }}
                                onDragLeave={(event) => {
                                    if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(null);
                                }}
                                onDrop={(event) => {
                                    event.preventDefault();
                                    if (dragging && allowed) move(dragging, column.status);
                                    endDrag();
                                }}
                                className={`flex min-h-64 snap-start flex-col rounded-2xl border p-2 transition ${
                                    over === column.status
                                        ? 'border-brand-400 bg-brand-50 ring-4 ring-brand-100'
                                        : allowed
                                          ? 'border-dashed border-brand-300 bg-brand-50/40'
                                          : target
                                            ? 'border-neutral-200 bg-neutral-50 opacity-50'
                                            : 'border-neutral-200 bg-neutral-50'
                                }`}
                            >
                                <header className="flex items-center gap-2 px-2 pt-1.5 pb-3">
                                    <span aria-hidden className={`size-2 rounded-full ${statusDots[column.status]}`} />
                                    <h2 className="text-sm font-semibold text-neutral-950">
                                        {labels.status(column.status)}
                                    </h2>
                                    <span className="rounded-full bg-white px-1.5 text-xs text-neutral-500 tabular-nums ring-1 ring-neutral-200">
                                        {column.total}
                                    </span>
                                </header>

                                <div className="flex flex-1 flex-col gap-2">
                                    {column.cards.map((card) => (
                                        <BoardCard
                                            key={card.number}
                                            card={card}
                                            projectKey={project.key}
                                            moving={moving === card.number}
                                            onMove={(to) => move(card, to)}
                                            onDragStart={startDrag(card)}
                                            onDragEnd={endDrag}
                                        />
                                    ))}

                                    {column.cards.length === 0 && (
                                        <p className="grid place-items-center rounded-xl border border-dashed border-neutral-200 px-4 py-8 text-center text-[13px] text-neutral-400">
                                            {allowed
                                                ? t('Drop here')
                                                : filtered
                                                  ? t('No issues match these filters.')
                                                  : t('Nothing here yet')}
                                        </p>
                                    )}

                                    {hidden > 0 && (
                                        <Link
                                            href={`/projects/${project.key}?status=${column.status}`}
                                            className="rounded-lg px-3 py-2 text-center text-[13px] text-neutral-500 transition hover:bg-white hover:text-brand-700"
                                        >
                                            {t(':count older in the issue list', { count: String(hidden) })}
                                        </Link>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>
            </div>

            <dialog
                ref={dialog}
                aria-labelledby="reopen-title"
                onClose={() => setReopening(null)}
                onClick={(event) => event.target === dialog.current && moving === null && dialog.current?.close()}
                className="m-auto w-[calc(100%-2rem)] max-w-md animate-menu-in rounded-2xl bg-white p-0 text-left shadow-2xl shadow-neutral-950/20 backdrop:bg-neutral-950/40 backdrop:backdrop-blur-[2px] motion-reduce:animate-none"
            >
                {reopening && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            send(reopening.card, reopening.to, note);
                        }}
                    >
                        <div className="flex gap-4 p-6">
                            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                                <RotateCcw className="size-5" strokeWidth={1.75} aria-hidden />
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1.5">
                                <h2 id="reopen-title" className="font-semibold text-neutral-950">
                                    {t('Reopen :issue?', { issue: reopening.card.reference })}
                                </h2>
                                <label className="flex flex-col gap-1.5">
                                    <span className={ui.label}>{t('Why is it being reopened?')}</span>
                                    <textarea
                                        value={note}
                                        onChange={(event) => setNote(event.target.value)}
                                        rows={3}
                                        required
                                        autoFocus
                                        placeholder={t('What still goes wrong?')}
                                        className={ui.textarea}
                                    />
                                    {errors.note && <span className={ui.error}>{errors.note}</span>}
                                </label>
                            </div>
                        </div>
                        <div className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-neutral-100 bg-neutral-50/70 px-6 py-4 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                disabled={moving !== null}
                                onClick={() => dialog.current?.close()}
                                className={ui.outlineButton}
                            >
                                {t('Cancel')}
                            </button>
                            <button type="submit" disabled={moving !== null} className={ui.primaryButton}>
                                <RotateCcw className="size-4" aria-hidden />
                                {t('Reopen')}
                            </button>
                        </div>
                    </form>
                )}
            </dialog>
        </AppLayout>
    );
}
