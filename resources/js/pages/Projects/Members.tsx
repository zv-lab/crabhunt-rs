import { Form, router, usePage } from '@inertiajs/react';
import { CircleDot, Eye, Flag, Lock, ShieldCheck, UserMinus, UserPlus, Users, Wrench } from 'lucide-react';
import { useState } from 'react';
import Avatar from '../../components/Avatar';
import ConfirmAction from '../../components/ConfirmAction';
import FilterTabs from '../../components/FilterTabs';
import KeyBadge from '../../components/KeyBadge';
import PageHeader from '../../components/PageHeader';
import SearchField from '../../components/SearchField';
import Select from '../../components/Select';
import UserPicker, { type PickableUser } from '../../components/UserPicker';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { useLabels } from '../../lib/labels';
import { useProjectTabs } from '../../lib/projects';
import { ui } from '../../lib/ui';
import { type Member, type Project, type Role, roles } from '../../types/project';

interface Props {
    project: Project;
    members: Member[];
    /** People with an account who aren't in the project yet; only managers get them. */
    candidates: PickableUser[];
    role: Role | null;
    can: { update: boolean; manageMembers: boolean };
}

export default function Members({ project, members, candidates, can }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const dates = useDates();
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

    const abilities: { role: Role; icon: typeof Eye; text: string }[] = [
        { role: 'viewer', icon: Eye, text: t('Sees issues and their activity.') },
        { role: 'reporter', icon: Flag, text: t('Reports issues, comments and confirms fixes to what they reported.') },
        { role: 'developer', icon: Wrench, text: t('Edits any issue and moves it through the workflow.') },
        { role: 'manager', icon: ShieldCheck, text: t('Does everything, and manages members and settings.') },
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
            <PageHeader tabs={tabs} title={t('Members')} eyebrow={<KeyBadge>{project.key}</KeyBadge>}>
                <p className="text-[15px] text-neutral-600">
                    {t(':count people can open :project.', { count: String(members.length), project: project.name })}
                </p>
            </PageHeader>

            <div className="grid items-start gap-6 px-4 py-8 sm:px-6 lg:px-10 xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-rows-[auto_1fr] xl:gap-8">
                {can.manageMembers && (
                    <Form
                        action={membersUrl}
                        method="post"
                        resetOnSuccess
                        options={{ preserveScroll: true }}
                        className={`${ui.card} flex flex-col gap-4 p-5 sm:p-6 xl:col-start-2 xl:row-start-1`}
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
                                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem] xl:grid-cols-1">
                                    <div className="flex flex-col gap-1">
                                        <UserPicker
                                            name="email"
                                            users={candidates}
                                            placeholder={t('Name or email of a registered user')}
                                            label={t('Email')}
                                            invalid={Boolean(errors.email)}
                                        />
                                        {errors.email && <span className={ui.error}>{errors.email}</span>}
                                    </div>
                                    <Select
                                        name="role"
                                        label={t('Role')}
                                        defaultValue="reporter"
                                        options={roleOptions}
                                    />
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className={`${ui.primaryButton} h-11 sm:col-span-2 xl:col-span-1`}
                                    >
                                        {t('Add member')}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                )}

                <section className={`${ui.card} min-w-0 overflow-hidden xl:col-start-1 xl:row-span-2 xl:row-start-1`}>
                    <div className="flex flex-col gap-3 border-b border-neutral-100 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <FilterTabs
                            label={t('Filter by role')}
                            tabs={filters.map(({ value, label }) => ({ value, label, count: count(value) }))}
                            value={shown}
                            onChange={setShown}
                        />
                        <SearchField
                            value={search}
                            onChange={setSearch}
                            placeholder={t('Search name or email')}
                            label={t('Search members')}
                            className="sm:w-64"
                        />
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
                            {visible.map((member) => {
                                const you = member.email === auth.user?.email;
                                // The server refuses to demote or remove the last manager, so the controls say so up front.
                                const lastManager = member.role === 'manager' && count('manager') === 1;

                                return (
                                    <li
                                        key={member.id}
                                        className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-neutral-50/70 sm:gap-4 sm:px-5"
                                    >
                                        <Avatar name={member.name} className="max-sm:size-9" />
                                        <div className="min-w-0 flex-1">
                                            <p className="flex items-center gap-2 truncate font-medium text-neutral-900">
                                                <span className="truncate">{member.name}</span>
                                                {you && (
                                                    <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600">
                                                        {t('You')}
                                                    </span>
                                                )}
                                            </p>
                                            <p className="truncate text-sm text-neutral-500">
                                                <span className="sm:hidden">
                                                    {member.open_issues > 0 &&
                                                        `${t(':count open', { count: String(member.open_issues) })} · `}
                                                </span>
                                                {member.email}
                                                <span className="hidden sm:inline" title={dates.full(member.joined_at)}>
                                                    {' · '}
                                                    {t('Joined :when', { when: dates.ago(member.joined_at) })}
                                                </span>
                                            </p>
                                        </div>
                                        <span
                                            className={`hidden shrink-0 items-center gap-1.5 text-sm tabular-nums sm:inline-flex ${
                                                member.open_issues > 0 ? 'text-neutral-700' : 'text-neutral-400'
                                            }`}
                                            title={t('Open issues assigned to :name', { name: member.name })}
                                        >
                                            <CircleDot
                                                className={`size-4 ${member.open_issues > 0 ? 'text-amber-500' : ''}`}
                                                aria-hidden
                                            />
                                            {t(':count open', { count: String(member.open_issues) })}
                                        </span>
                                        {can.manageMembers ? (
                                            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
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
                                                    disabled={lastManager}
                                                    className="w-28 sm:w-32"
                                                />
                                                {lastManager ? (
                                                    <span
                                                        title={t('A project needs at least one manager.')}
                                                        className="grid size-8 place-items-center text-neutral-300"
                                                    >
                                                        <Lock className="size-4" aria-hidden />
                                                        <span className="sr-only">
                                                            {t('A project needs at least one manager.')}
                                                        </span>
                                                    </span>
                                                ) : (
                                                    <ConfirmAction
                                                        href={`${membersUrl}/${member.id}`}
                                                        preserveScroll
                                                        label={t('Remove :name', { name: member.name })}
                                                        title={
                                                            you
                                                                ? t('Leave :project?', { project: project.name })
                                                                : t('Remove :name?', { name: member.name })
                                                        }
                                                        message={
                                                            you
                                                                ? t('You lose access to :project.', {
                                                                      project: project.name,
                                                                  })
                                                                : t('They lose access to :project.', {
                                                                      project: project.name,
                                                                  })
                                                        }
                                                        confirmLabel={you ? t('Leave') : t('Remove')}
                                                        className="grid size-8 cursor-pointer place-items-center rounded-md text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                                                    >
                                                        <UserMinus className="size-4" aria-hidden />
                                                    </ConfirmAction>
                                                )}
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

                <section className={`${ui.card} xl:col-start-2 xl:row-start-2`}>
                    <h2 className="border-b border-neutral-100 px-5 py-4 font-semibold text-neutral-950">
                        {t('What each role can do')}
                    </h2>
                    <ul className="flex flex-col gap-4 p-5">
                        {abilities.map(({ role, icon: Icon, text }) => (
                            <li key={role} className="flex gap-3">
                                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                                    <Icon className="size-4" aria-hidden />
                                </span>
                                <span className="text-sm">
                                    <span className="flex items-center gap-2 font-medium text-neutral-950">
                                        {labels.role(role)}
                                        <span className="rounded-full bg-neutral-100 px-1.5 text-xs font-normal text-neutral-500 tabular-nums">
                                            {count(role)}
                                        </span>
                                    </span>
                                    <span className="mt-0.5 block leading-relaxed text-neutral-500">{text}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </AppLayout>
    );
}
