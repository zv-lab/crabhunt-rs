import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowRightLeft,
    AtSign,
    Bell,
    Check,
    CheckCheck,
    Mail,
    MailOpen,
    MessageSquare,
    Trash2,
    UserCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Avatar from '../../components/Avatar';
import Checkbox from '../../components/Checkbox';
import ConfirmAction from '../../components/ConfirmAction';
import EmailNotificationsSwitch from '../../components/EmailNotificationsSwitch';
import FilterTabs from '../../components/FilterTabs';
import { StatusBadge } from '../../components/IssueBadges';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { useSentence } from '../../lib/sentence';
import { ui } from '../../lib/ui';
import type { InboxEntry, NotificationKind } from '../../types/notification';
import type { Paginated } from '../../types/pagination';

const kinds: Record<NotificationKind, { icon: typeof Bell; tone: string }> = {
    assigned: { icon: UserCheck, tone: 'bg-brand-50 text-brand-600 ring-brand-100' },
    moved: { icon: ArrowRightLeft, tone: 'bg-amber-50 text-amber-600 ring-amber-100' },
    commented: { icon: MessageSquare, tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
    mentioned: { icon: AtSign, tone: 'bg-violet-50 text-violet-600 ring-violet-100' },
};

interface Props {
    notifications: Paginated<InboxEntry>;
    total: number;
    /** How many times someone mentioned the reader, read or not. */
    mentions: number;
    filters: { unread?: boolean; mentions?: boolean };
    email_notifications: boolean;
}

type Shown = 'all' | 'unread' | 'mentions';

/** The reader's own name inside a quoted comment, picked out so the eye lands on it. */
function Quote({ text, name }: { text: string; name?: string }) {
    const self = name ? `@${name}` : null;
    const at = self ? text.toLowerCase().indexOf(self.toLowerCase()) : -1;
    if (!self || at < 0) return <>{text}</>;

    return (
        <>
            {text.slice(0, at)}
            <mark className="rounded bg-amber-50 px-0.5 font-medium text-amber-800">
                {text.slice(at, at + self.length)}
            </mark>
            {text.slice(at + self.length)}
        </>
    );
}

export default function Index({ notifications, total, mentions, filters, email_notifications: emailOn }: Props) {
    const { auth } = usePage().props;
    const t = useTrans();
    const sentence = useSentence();
    const { full, ago } = useDates();
    const shown: Shown = filters.mentions ? 'mentions' : filters.unread ? 'unread' : 'all';
    const [selected, setSelected] = useState<number[]>([]);

    // Picks only make sense for rows on screen, so a new page or a deletion drops the rest.
    useEffect(() => {
        const onPage = new Set(notifications.data.map((entry) => entry.id));
        setSelected((selected) => selected.filter((id) => onPage.has(id)));
    }, [notifications.data]);

    const pageIds = notifications.data.map((entry) => entry.id);
    const picked = notifications.data.filter((entry) => selected.includes(entry.id));
    const allPicked = pageIds.length > 0 && selected.length === pageIds.length;
    const toggle = (id: number) =>
        setSelected((selected) =>
            selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id],
        );
    const act = (method: 'post' | 'delete', url: string) =>
        router.visit(url, {
            method,
            data: { ids: selected },
            preserveScroll: true,
            onSuccess: () => setSelected([]),
        });

    const describe = (entry: InboxEntry) => {
        const name = entry.actor ?? t('Someone');
        switch (entry.kind) {
            case 'assigned':
                return sentence(':name assigned this issue to you', name);
            case 'moved':
                return sentence(':name moved this issue', name);
            case 'commented':
                return sentence(':name commented on this issue', name);
            case 'mentioned':
                return sentence(':name mentioned you on this issue', name);
        }
    };

    const day = (value: string) => {
        const date = new Date(value);
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(today.getDate() - 1);

        if (date.toDateString() === today.toDateString()) return t('Today');
        if (date.toDateString() === yesterday.toDateString()) return t('Yesterday');
        return t('Earlier');
    };

    const groups = notifications.data.reduce<{ label: string; entries: InboxEntry[] }[]>((groups, entry) => {
        const label = day(entry.created_at);
        const last = groups.at(-1);
        if (last?.label === label) {
            last.entries.push(entry);
        } else {
            groups.push({ label, entries: [entry] });
        }
        return groups;
    }, []);

    const show = (value: Shown) =>
        router.get('/notifications', value === 'all' ? {} : { [value]: 'true' }, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });

    const topics = [
        { kind: 'assigned' as const, text: t('An issue is assigned to you') },
        { kind: 'moved' as const, text: t('An issue you take part in changes status') },
        { kind: 'commented' as const, text: t('Someone comments on an issue you take part in') },
        { kind: 'mentioned' as const, text: t('Someone mentions you as @name') },
    ];

    return (
        <AppLayout title={t('Notifications')}>
            <PageHeader
                title={t('Notifications')}
                actions={
                    auth.unread > 0 && (
                        <Link
                            href="/notifications/read"
                            method="post"
                            as="button"
                            preserveScroll
                            className={ui.outlineButton}
                        >
                            <CheckCheck className="size-4" aria-hidden />
                            {t('Mark all as read')}
                        </Link>
                    )
                }
            >
                <p className="text-[15px] text-neutral-600">
                    {auth.unread > 0
                        ? t(':count unread notifications', { count: String(auth.unread) })
                        : t("You're all caught up.")}
                </p>
            </PageHeader>

            <div className="grid items-start gap-8 px-4 py-8 sm:px-6 lg:px-10 xl:grid-cols-[minmax(0,1fr)_340px]">
                <section className={`${ui.card} min-w-0 overflow-hidden`}>
                    <div className="flex min-h-[61px] items-center gap-4 border-b border-neutral-100 py-3 pr-3 pl-5 sm:pl-6">
                        <Checkbox
                            aria-label={t('Select every notification on this page')}
                            checked={allPicked}
                            indeterminate={selected.length > 0 && !allPicked}
                            disabled={pageIds.length === 0}
                            onChange={() => setSelected(allPicked ? [] : pageIds)}
                        />
                        {selected.length > 0 ? (
                            <div
                                role="toolbar"
                                aria-label={t('Selected notifications')}
                                className="flex flex-1 flex-wrap items-center gap-2"
                            >
                                <span className="mr-1 text-sm font-medium text-neutral-900">
                                    {t(':count selected', { count: String(selected.length) })}
                                </span>
                                {picked.some((entry) => !entry.read) && (
                                    <button
                                        type="button"
                                        onClick={() => act('post', '/notifications/read')}
                                        className={ui.smallButton}
                                    >
                                        <Check className="size-3.5" aria-hidden />
                                        {t('Mark as read')}
                                    </button>
                                )}
                                {picked.some((entry) => entry.read) && (
                                    <button
                                        type="button"
                                        onClick={() => act('delete', '/notifications/read')}
                                        className={ui.smallButton}
                                    >
                                        <MailOpen className="size-3.5" aria-hidden />
                                        {t('Mark as unread')}
                                    </button>
                                )}
                                <ConfirmAction
                                    href="/notifications"
                                    data={{ ids: selected }}
                                    preserveScroll
                                    onSuccess={() => setSelected([])}
                                    title={t('Delete :count notifications?', { count: String(selected.length) })}
                                    message={t('They leave your inbox for good. The issues and their comments stay.')}
                                    confirmLabel={t('Delete')}
                                    className={`${ui.smallButton} hover:border-red-200 hover:text-red-700`}
                                >
                                    <Trash2 className="size-3.5" aria-hidden />
                                    {t('Delete')}
                                </ConfirmAction>
                                <button
                                    type="button"
                                    onClick={() => setSelected([])}
                                    className="ml-auto cursor-pointer rounded-md px-2 py-1 text-sm text-neutral-500 transition hover:text-neutral-900"
                                >
                                    {t('Clear selection')}
                                </button>
                            </div>
                        ) : (
                            <FilterTabs
                                label={t('Filter notifications')}
                                tabs={[
                                    { value: 'all', label: t('All'), count: total },
                                    { value: 'unread', label: t('Unread'), count: auth.unread },
                                    { value: 'mentions', label: t('Mentions'), count: mentions },
                                ]}
                                value={shown}
                                onChange={show}
                            />
                        )}
                    </div>

                    {notifications.data.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                            <span className="grid size-12 place-items-center rounded-full bg-neutral-50 text-neutral-400 ring-1 ring-neutral-200">
                                {shown === 'mentions' ? (
                                    <AtSign className="size-5" strokeWidth={1.75} aria-hidden />
                                ) : (
                                    <Bell className="size-5" strokeWidth={1.75} aria-hidden />
                                )}
                            </span>
                            <p className="max-w-sm text-sm text-neutral-500">
                                {shown === 'mentions'
                                    ? t(
                                          'No one has mentioned you yet. When someone writes @:name in a comment or description, it shows up here.',
                                          { name: auth.user?.name ?? '' },
                                      )
                                    : shown === 'unread'
                                      ? t("You've read everything.")
                                      : t(
                                            "You're all caught up. Assignments, status changes and replies on your issues show up here.",
                                        )}
                            </p>
                            {shown !== 'all' && total > 0 && (
                                <button
                                    type="button"
                                    onClick={() => show('all')}
                                    className="cursor-pointer text-sm font-medium text-brand-700 hover:text-brand-900"
                                >
                                    {t('Show all notifications')}
                                </button>
                            )}
                        </div>
                    ) : (
                        groups.map((group) => (
                            <div key={group.label}>
                                <h2 className="border-b border-neutral-100 bg-neutral-50/70 px-5 py-2 text-xs font-medium text-neutral-500 sm:px-6">
                                    {group.label}
                                </h2>
                                <ul className="divide-y divide-neutral-100">
                                    {group.entries.map((entry) => {
                                        const { icon: Icon, tone } = kinds[entry.kind];
                                        const time = (
                                            <time
                                                dateTime={entry.created_at}
                                                title={full(entry.created_at)}
                                                className="text-xs whitespace-nowrap text-neutral-400"
                                            >
                                                {ago(entry.created_at)}
                                            </time>
                                        );

                                        const isPicked = selected.includes(entry.id);

                                        return (
                                            <li
                                                key={entry.id}
                                                className={`relative flex items-start transition hover:bg-neutral-50 ${
                                                    isPicked ? 'bg-brand-50/70' : entry.read ? '' : 'bg-brand-50/30'
                                                }`}
                                            >
                                                {!entry.read && (
                                                    <span
                                                        aria-hidden
                                                        className="absolute inset-y-0 left-0 w-0.5 bg-brand-600"
                                                    />
                                                )}
                                                <label className="flex shrink-0 cursor-pointer self-stretch pt-[30px] pl-5 sm:pl-6">
                                                    <Checkbox
                                                        checked={isPicked}
                                                        onChange={() => toggle(entry.id)}
                                                        aria-label={t('Select :reference', {
                                                            reference: entry.reference,
                                                        })}
                                                    />
                                                </label>
                                                <Link
                                                    href={`/notifications/${entry.id}`}
                                                    method="put"
                                                    as="button"
                                                    className="group flex min-w-0 flex-1 cursor-pointer items-start gap-4 py-4 pr-5 pl-4 text-left sm:pr-6"
                                                >
                                                    <span className="relative shrink-0">
                                                        <Avatar name={entry.actor ?? '?'} />
                                                        <span
                                                            className={`absolute -right-1.5 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-white ${tone}`}
                                                        >
                                                            <Icon className="size-3" aria-hidden />
                                                        </span>
                                                    </span>

                                                    <span className="min-w-0 flex-1">
                                                        <span
                                                            className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm ${
                                                                entry.read ? 'text-neutral-500' : 'text-neutral-700'
                                                            }`}
                                                        >
                                                            <span>{describe(entry)}</span>
                                                            {entry.kind === 'moved' && entry.status && (
                                                                <StatusBadge status={entry.status} />
                                                            )}
                                                        </span>
                                                        <span className="mt-1.5 flex min-w-0 items-baseline gap-2">
                                                            <span className="shrink-0 font-mono text-[13px] font-medium text-neutral-500 group-hover:text-brand-700">
                                                                {entry.reference}
                                                            </span>
                                                            <span
                                                                className={`line-clamp-2 text-[15px] sm:line-clamp-1 ${
                                                                    entry.read
                                                                        ? 'text-neutral-700'
                                                                        : 'font-medium text-neutral-950'
                                                                }`}
                                                            >
                                                                {entry.title}
                                                            </span>
                                                        </span>
                                                        {entry.excerpt && (
                                                            <span
                                                                className={`mt-2 line-clamp-2 border-l-2 pl-3 text-[13px] leading-relaxed ${
                                                                    entry.kind === 'mentioned'
                                                                        ? 'border-violet-200'
                                                                        : 'border-neutral-200'
                                                                } ${entry.read ? 'text-neutral-500' : 'text-neutral-600'}`}
                                                            >
                                                                <Quote text={entry.excerpt} name={auth.user?.name} />
                                                            </span>
                                                        )}
                                                        <span className="mt-1.5 block sm:hidden">{time}</span>
                                                    </span>

                                                    <span className="hidden shrink-0 items-center gap-3 pt-0.5 sm:flex">
                                                        {time}
                                                        <span
                                                            className={`size-2 rounded-full ${entry.read ? 'bg-transparent' : 'bg-brand-600'}`}
                                                            aria-label={entry.read ? undefined : t('Unread')}
                                                        />
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        ))
                    )}

                    {notifications.last_page > 1 && (
                        <div className="border-t border-neutral-100 px-5 py-4 sm:px-6">
                            <Pagination page={notifications} />
                        </div>
                    )}
                </section>

                <aside className="flex flex-col gap-6 xl:sticky xl:top-24">
                    <section className={ui.card}>
                        <div className="flex items-start gap-4 p-5">
                            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                                <Mail className="size-5" aria-hidden />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p id="email-label" className="font-medium text-neutral-950">
                                    {t('Email me as well')}
                                </p>
                                <p className="mt-0.5 text-sm break-words text-neutral-500">
                                    {t('Get a copy of each notification at :email.', {
                                        email: auth.user?.email ?? '',
                                    })}
                                </p>
                            </div>
                            <EmailNotificationsSwitch enabled={emailOn} labelledBy="email-label" />
                        </div>
                    </section>

                    <section className={ui.card}>
                        <h2 className="border-b border-neutral-100 px-5 py-4 font-semibold text-neutral-950">
                            {t("You're notified when")}
                        </h2>
                        <ul className="flex flex-col gap-3.5 p-5">
                            {topics.map(({ kind, text }) => {
                                const { icon: Icon, tone } = kinds[kind];

                                return (
                                    <li key={kind} className="flex items-center gap-3 text-sm text-neutral-600">
                                        <span
                                            className={`grid size-7 shrink-0 place-items-center rounded-lg ring-1 ${tone}`}
                                        >
                                            <Icon className="size-3.5" aria-hidden />
                                        </span>
                                        {text}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                </aside>
            </div>
        </AppLayout>
    );
}
