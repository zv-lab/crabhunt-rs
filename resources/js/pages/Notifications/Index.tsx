import { Link, router, usePage } from '@inertiajs/react';
import { ArrowRightLeft, Bell, CheckCheck, Mail, MessageSquare, UserCheck } from 'lucide-react';
import Avatar from '../../components/Avatar';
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
};

interface Props {
    notifications: Paginated<InboxEntry>;
    total: number;
    filters: { unread?: boolean };
    email_notifications: boolean;
}

export default function Index({ notifications, total, filters, email_notifications: emailOn }: Props) {
    const { auth } = usePage().props;
    const t = useTrans();
    const sentence = useSentence();
    const { full, ago } = useDates();
    const shown = filters.unread ? 'unread' : 'all';

    const describe = (entry: InboxEntry) => {
        const name = entry.actor ?? t('Someone');
        switch (entry.kind) {
            case 'assigned':
                return sentence(':name assigned this issue to you', name);
            case 'moved':
                return sentence(':name moved this issue', name);
            case 'commented':
                return sentence(':name commented on this issue', name);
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

    const show = (value: 'all' | 'unread') =>
        router.get('/notifications', value === 'unread' ? { unread: 'true' } : {}, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
        });

    const topics = [
        { kind: 'assigned' as const, text: t('An issue is assigned to you') },
        { kind: 'moved' as const, text: t('An issue you take part in changes status') },
        { kind: 'commented' as const, text: t('Someone comments on an issue you take part in') },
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
                    <div className="border-b border-neutral-100 p-3">
                        <FilterTabs
                            label={t('Filter notifications')}
                            tabs={[
                                { value: 'all', label: t('All'), count: total },
                                { value: 'unread', label: t('Unread'), count: auth.unread },
                            ]}
                            value={shown}
                            onChange={show}
                        />
                    </div>

                    {notifications.data.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
                            <span className="grid size-12 place-items-center rounded-full bg-neutral-50 text-neutral-400 ring-1 ring-neutral-200">
                                <Bell className="size-5" strokeWidth={1.75} aria-hidden />
                            </span>
                            <p className="max-w-sm text-sm text-neutral-500">
                                {shown === 'unread'
                                    ? t("You've read everything.")
                                    : t(
                                          "You're all caught up. Assignments, status changes and replies on your issues show up here.",
                                      )}
                            </p>
                            {shown === 'unread' && total > 0 && (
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

                                        return (
                                            <li key={entry.id} className="relative">
                                                {!entry.read && (
                                                    <span
                                                        aria-hidden
                                                        className="absolute inset-y-0 left-0 w-0.5 bg-brand-600"
                                                    />
                                                )}
                                                <Link
                                                    href={`/notifications/${entry.id}`}
                                                    method="put"
                                                    as="button"
                                                    className={`group flex w-full cursor-pointer items-start gap-4 px-5 py-4 text-left transition hover:bg-neutral-50 sm:px-6 ${
                                                        entry.read ? '' : 'bg-brand-50/30'
                                                    }`}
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
                            <button
                                type="button"
                                role="switch"
                                aria-checked={emailOn}
                                aria-labelledby="email-label"
                                onClick={() =>
                                    router.put(
                                        '/notification-settings',
                                        { email_notifications: !emailOn },
                                        { preserveScroll: true, preserveState: true },
                                    )
                                }
                                className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition ${
                                    emailOn ? 'bg-brand-600' : 'bg-neutral-300'
                                }`}
                            >
                                <span
                                    className={`inline-block size-5 rounded-full bg-white shadow-sm transition ${
                                        emailOn ? 'translate-x-5.5' : 'translate-x-0.5'
                                    }`}
                                />
                            </button>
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
