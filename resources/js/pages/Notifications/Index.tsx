import { Link, router, usePage } from '@inertiajs/react';
import { Bell, CheckCheck, CircleDot, Mail, MessageSquare, UserCheck } from 'lucide-react';
import Avatar from '../../components/Avatar';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useLabels } from '../../lib/labels';
import { ui } from '../../lib/ui';
import type { InboxEntry, NotificationKind } from '../../types/notification';
import type { Paginated } from '../../types/pagination';

const icons: Record<NotificationKind, typeof Bell> = {
    assigned: UserCheck,
    moved: CircleDot,
    commented: MessageSquare,
};

interface Props {
    notifications: Paginated<InboxEntry>;
    email_notifications: boolean;
}

export default function Index({ notifications, email_notifications: emailOn }: Props) {
    const { auth, locale } = usePage().props;
    const t = useTrans();
    const labels = useLabels();
    const when = (value: string) =>
        new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

    const sentence = (entry: InboxEntry) => {
        const name = entry.actor ?? t('Someone');
        switch (entry.kind) {
            case 'assigned':
                return t(':name assigned this issue to you', { name });
            case 'moved':
                return t(':name moved this issue to :status', {
                    name,
                    status: entry.status ? labels.status(entry.status) : '',
                });
            case 'commented':
                return t(':name commented on this issue', { name });
        }
    };

    return (
        <AppLayout title={t('Notifications')}>
            <PageHeader
                title={t('Notifications')}
                breadcrumbs={[{ label: t('Notifications') }]}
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
            />

            <div className="flex max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10">
                <div className={`${ui.card} flex items-center gap-4 px-5 py-4 sm:px-6`}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                        <Mail className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p id="email-label" className="text-sm font-medium text-neutral-950">
                            {t('Email me as well')}
                        </p>
                        <p className="text-sm text-neutral-500">
                            {t('Get a copy of each notification at :email.', { email: auth.user?.email ?? '' })}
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
                                { preserveScroll: true },
                            )
                        }
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition ${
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

                {notifications.data.length === 0 ? (
                    <div className={`${ui.card} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
                        <Bell className="size-10 text-neutral-300" aria-hidden />
                        <p className="text-neutral-600">
                            {t(
                                "You're all caught up. Assignments, status changes and replies on your issues show up here.",
                            )}
                        </p>
                    </div>
                ) : (
                    <>
                        <ul className={`${ui.card} divide-y divide-neutral-100 overflow-hidden`}>
                            {notifications.data.map((entry) => {
                                const Icon = icons[entry.kind];

                                return (
                                    <li key={entry.id}>
                                        <Link
                                            href={`/notifications/${entry.id}`}
                                            method="put"
                                            as="button"
                                            className={`group flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-neutral-50 sm:px-6 ${
                                                entry.read ? '' : 'bg-brand-50/40'
                                            }`}
                                        >
                                            <div className="relative shrink-0">
                                                <Avatar name={entry.actor ?? '?'} />
                                                <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-white text-brand-600 shadow-xs ring-1 ring-neutral-200">
                                                    <Icon className="size-3" aria-hidden />
                                                </span>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p
                                                    className={`text-sm ${entry.read ? 'text-neutral-600' : 'font-medium text-neutral-950'}`}
                                                >
                                                    {sentence(entry)}
                                                </p>
                                                <p className="mt-1 truncate text-sm text-neutral-600">
                                                    <span className="mr-2 font-mono text-[13px] font-medium text-neutral-500 group-hover:text-brand-700">
                                                        {entry.reference}
                                                    </span>
                                                    {entry.title}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-400">
                                                    {when(entry.created_at)}
                                                </p>
                                            </div>
                                            {!entry.read && (
                                                <span
                                                    className="mt-2 size-2 shrink-0 rounded-full bg-brand-600"
                                                    aria-label={t('Unread')}
                                                />
                                            )}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                        <Pagination page={notifications} />
                    </>
                )}
            </div>
        </AppLayout>
    );
}
