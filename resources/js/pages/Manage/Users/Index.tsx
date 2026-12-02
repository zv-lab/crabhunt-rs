import { Link, usePage } from '@inertiajs/react';
import { ChevronRight, KeyRound, Users } from 'lucide-react';
import { useState } from 'react';
import Avatar from '../../../components/Avatar';
import FilterTabs from '../../../components/FilterTabs';
import ManageHeader from '../../../components/ManageHeader';
import SearchField from '../../../components/SearchField';
import AppLayout from '../../../layouts/AppLayout';
import { useDates } from '../../../lib/dates';
import { useTrans } from '../../../lib/i18n';
import { ui } from '../../../lib/ui';
import type { Account } from '../../../types/account';

type Filter = 'all' | 'admins' | 'disabled';

const matches: Record<Filter, (account: Account) => boolean> = {
    all: () => true,
    admins: (account) => account.is_admin,
    disabled: (account) => account.disabled,
};

export default function Index({ users }: { users: Account[] }) {
    const { auth, name } = usePage().props;
    const t = useTrans();
    const dates = useDates();
    const [shown, setShown] = useState<Filter>('all');
    const [search, setSearch] = useState('');

    const term = search.trim().toLowerCase();
    const visible = users.filter(
        (account) => matches[shown](account) && `${account.name} ${account.email}`.toLowerCase().includes(term),
    );
    const filters: { value: Filter; label: string }[] = [
        { value: 'all', label: t('Everyone') },
        { value: 'admins', label: t('Administrators') },
        { value: 'disabled', label: t('Turned off') },
    ];
    const active = users.filter((account) => !account.disabled).length;

    return (
        <AppLayout title={t('Users')} breadcrumbs={[{ label: t('Manage'), href: '/manage' }, { label: t('Users') }]}>
            <ManageHeader current="users">
                <p className="text-[15px] text-neutral-600">
                    {t(':count accounts can sign in to :site.', { count: String(active), site: name })}
                </p>
            </ManageHeader>

            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <section className={`${ui.card} overflow-hidden`}>
                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <FilterTabs
                            label={t('Filter accounts')}
                            tabs={filters.map(({ value, label }) => ({
                                value,
                                label,
                                count: users.filter(matches[value]).length,
                            }))}
                            value={shown}
                            onChange={setShown}
                        />
                        <SearchField
                            value={search}
                            onChange={setSearch}
                            placeholder={t('Search name or email')}
                            label={t('Search accounts')}
                            className="sm:w-64"
                        />
                    </div>

                    {visible.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
                            <Users className="size-9 text-neutral-300" aria-hidden />
                            <p className="text-neutral-600">{t('No accounts match.')}</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setShown('all');
                                }}
                                className={ui.outlineButton}
                            >
                                {t('Clear filters')}
                            </button>
                        </div>
                    ) : (
                        <ul className="divide-y divide-neutral-100">
                            {visible.map((account) => (
                                <li key={account.id}>
                                    <Link
                                        href={`/manage/users/${account.id}/edit`}
                                        className="group flex items-center gap-3 px-4 py-3.5 transition hover:bg-neutral-50/70 sm:gap-4 sm:px-5"
                                    >
                                        <Avatar
                                            name={account.name}
                                            className={`max-sm:size-9 ${account.disabled ? 'opacity-40 grayscale' : ''}`}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="flex items-center gap-2 font-medium text-neutral-900">
                                                <span
                                                    className={`truncate ${account.disabled ? 'text-neutral-500' : ''}`}
                                                >
                                                    {account.name}
                                                </span>
                                                {account.id === auth.user?.id && (
                                                    <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600">
                                                        {t('You')}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="truncate text-sm text-neutral-500">
                                                {account.email}
                                                <span
                                                    className="hidden sm:inline"
                                                    title={dates.full(account.created_at)}
                                                >
                                                    {' · '}
                                                    {t('Joined :when', { when: dates.ago(account.created_at) })}
                                                </span>
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            {account.uses_sso && (
                                                <span
                                                    className="hidden items-center gap-1 rounded-md bg-neutral-100 px-2 py-1 text-xs font-medium text-neutral-600 sm:inline-flex"
                                                    title={t('Also signs in with single sign-on')}
                                                >
                                                    <KeyRound className="size-3" aria-hidden />
                                                    SSO
                                                </span>
                                            )}
                                            {account.disabled && (
                                                <span className="rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700">
                                                    {t('Turned off')}
                                                </span>
                                            )}
                                            {account.is_admin && (
                                                <span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700">
                                                    {t('Administrator')}
                                                </span>
                                            )}
                                            <ChevronRight
                                                className="size-4 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
                                                aria-hidden
                                            />
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
