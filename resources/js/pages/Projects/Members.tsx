import { Form, router, usePage } from '@inertiajs/react';
import { Search, UserMinus, UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import Avatar from '../../components/Avatar';
import ConfirmAction from '../../components/ConfirmAction';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { useLabels } from '../../lib/labels';
import { useProjectTabs } from '../../lib/projects';
import { ui } from '../../lib/ui';
import { type Member, type Project, type Role, roles } from '../../types/project';

interface Props {
    project: Project;
    members: Member[];
    role: Role | null;
    can: { update: boolean; manageMembers: boolean };
}

export default function Members({ project, members, can }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const tabs = useProjectTabs(project, can.update, 'members');
    // Changing a role or removing a member happens outside the add-member form, so its errors live on the page.
    const { errors, auth } = usePage().props;
    const memberError = errors.member ?? errors.role;
    const membersUrl = `/projects/${project.key}/members`;
    const [shown, setShown] = useState<Role | 'all'>('all');
    const [search, setSearch] = useState('');

    const roleOptions = [...roles].reverse().map((value) => ({ value, label: labels.role(value) }));
    const count = (role: Role | 'all') => members.filter((member) => role === 'all' || member.role === role).length;
    const filters: { value: Role | 'all'; label: string }[] = [
        { value: 'all', label: t('Everyone') },
        ...roleOptions.filter(({ value }) => count(value) > 0),
    ];

    const term = search.trim().toLowerCase();
    const visible = members.filter(
        (member) =>
            (shown === 'all' || member.role === shown) && `${member.name} ${member.email}`.toLowerCase().includes(term),
    );

    return (
        <AppLayout
            title={`${project.key} · ${project.name}`}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Members') },
            ]}
        >
            <PageHeader tabs={tabs} title={t('Members')}>
                <p className="text-[15px] text-neutral-600">
                    {t(':count people can open :project.', { count: String(members.length), project: project.name })}
                </p>
            </PageHeader>

            <div className="flex flex-col gap-6 px-4 py-8 sm:px-6 lg:px-10">
                {can.manageMembers && (
                    <Form
                        action={membersUrl}
                        method="post"
                        resetOnSuccess
                        options={{ preserveScroll: true }}
                        className={`${ui.card} flex flex-col gap-4 p-5 sm:p-6`}
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex items-center gap-3">
                                    <span className="grid size-9 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                                        <UserPlus className="size-[18px]" strokeWidth={1.75} aria-hidden />
                                    </span>
                                    <div>
                                        <h2 className="font-semibold text-neutral-950">{t('Add a member')}</h2>
                                        <p className="text-sm text-neutral-500">
                                            {t('They need an account on CrabHunt first.')}
                                        </p>
                                    </div>
                                </div>
                                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
                                    <div className="flex flex-col gap-1">
                                        <input
                                            type="email"
                                            name="email"
                                            required
                                            placeholder={t('Email of a registered user')}
                                            aria-label={t('Email')}
                                            aria-invalid={Boolean(errors.email) || undefined}
                                            className={ui.input}
                                        />
                                        {errors.email && <span className={ui.error}>{errors.email}</span>}
                                    </div>
                                    <Select
                                        name="role"
                                        label={t('Role')}
                                        defaultValue="reporter"
                                        options={roleOptions}
                                    />
                                    <button type="submit" disabled={processing} className={`${ui.primaryButton} h-11`}>
                                        {t('Add member')}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}

                <section className={`${ui.card} overflow-hidden`}>
                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div
                            role="tablist"
                            aria-label={t('Filter by role')}
                            className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]"
                        >
                            {filters.map(({ value, label }) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="tab"
                                    aria-selected={shown === value}
                                    onClick={() => setShown(value)}
                                    className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm whitespace-nowrap text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 aria-selected:bg-neutral-100 aria-selected:font-medium aria-selected:text-neutral-950"
                                >
                                    {label}
                                    <span className="rounded-full bg-white px-1.5 text-xs text-neutral-500 tabular-nums ring-1 ring-neutral-200">
                                        {count(value)}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <label className="flex h-9 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 sm:w-64">
                            <Search className="size-4 shrink-0 text-neutral-400" aria-hidden />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder={t('Search name or email')}
                                aria-label={t('Search members')}
                                className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
                            />
                        </label>
                    </div>

                    {memberError && (
                        <p role="alert" className="border-b border-red-100 bg-red-50 px-5 py-2.5 text-sm text-red-700">
                            {memberError}
                        </p>
                    )}

                    {visible.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
                            <Users className="size-9 text-neutral-300" aria-hidden />
                            <p className="text-neutral-600">{t('No members match.')}</p>
                        </div>
                    ) : (
                        <ul className="divide-y divide-neutral-100">
                            {visible.map((member) => {
                                const you = member.email === auth.user?.email;

                                return (
                                    <li
                                        key={member.id}
                                        className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5 transition hover:bg-neutral-50/70 sm:flex-nowrap"
                                    >
                                        <Avatar name={member.name} />
                                        <div className="min-w-0 flex-1">
                                            <p className="flex items-center gap-2 truncate font-medium text-neutral-900">
                                                <span className="truncate">{member.name}</span>
                                                {you && (
                                                    <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600">
                                                        {t('You')}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="truncate text-sm text-neutral-500">{member.email}</p>
                                        </div>
                                        {can.manageMembers ? (
                                            <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                                                <Select
                                                    size="small"
                                                    align="end"
                                                    label={t('Role of :name', { name: member.name })}
                                                    value={member.role}
                                                    onChange={(role) =>
                                                        router.put(
                                                            `${membersUrl}/${member.id}`,
                                                            { role },
                                                            { preserveScroll: true },
                                                        )
                                                    }
                                                    options={roleOptions}
                                                    className="w-32"
                                                />
                                                <ConfirmAction
                                                    href={`${membersUrl}/${member.id}`}
                                                    preserveScroll
                                                    label={t('Remove :name', { name: member.name })}
                                                    title={t('Remove :name?', { name: member.name })}
                                                    message={t('They lose access to :project.', {
                                                        project: project.name,
                                                    })}
                                                    confirmLabel={t('Remove')}
                                                    className="grid size-8 cursor-pointer place-items-center rounded-md text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <UserMinus className="size-4" aria-hidden />
                                                </ConfirmAction>
                                            </div>
                                        ) : (
                                            <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                                                {labels.role(member.role)}
                                            </span>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
