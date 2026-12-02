import { Link, usePage } from '@inertiajs/react';
import {
    ChevronRight,
    CircleDot,
    FolderKanban,
    KeyRound,
    ShieldCheck,
    Siren,
    UserRound,
    UserRoundX,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import Avatar from '../../components/Avatar';
import { statusDots } from '../../components/IssueBadges';
import KeyBadge from '../../components/KeyBadge';
import ManageHeader from '../../components/ManageHeader';
import ProgressBar from '../../components/ProgressBar';
import ProjectProgress from '../../components/ProjectProgress';
import StatCard from '../../components/StatCard';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { useTrans } from '../../lib/i18n';
import { useLabels } from '../../lib/labels';
import { ui } from '../../lib/ui';
import type { Account } from '../../types/account';
import type { Status } from '../../types/issue';
import type { ProjectSummary } from '../../types/project';

interface Props {
    accounts: { active: number; admins: number; disabled: number; single_sign_on: number; recent: number };
    issues: Record<Status, number> & { recent: number; unassigned: number; urgent: number };
    projects: ProjectSummary[];
    project_total: number;
    newest: Account[];
}

const statuses: Status[] = ['new', 'in_progress', 'resolved', 'closed'];

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <section className={`${ui.card} min-w-0 overflow-hidden`}>
            <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4 sm:px-6">
                <h2 className="font-semibold text-neutral-950">{title}</h2>
                {aside}
            </header>
            {children}
        </section>
    );
}

/** One line of a breakdown: what it counts, and how many. */
function Tally({
    icon: Icon,
    label,
    value,
    tone = 'text-neutral-400',
}: {
    icon: LucideIcon;
    label: string;
    value: number;
    tone?: string;
}) {
    return (
        <li className="flex items-center gap-3 px-5 py-3 text-sm sm:px-6">
            <Icon className={`size-4 shrink-0 ${tone}`} aria-hidden />
            <span className="flex-1 text-neutral-700">{label}</span>
            <span className="font-semibold text-neutral-950 tabular-nums">{value}</span>
        </li>
    );
}

export default function Overview({ accounts, issues, projects, project_total: projectTotal, newest }: Props) {
    const { name } = usePage().props;
    const t = useTrans();
    const labels = useLabels();
    const dates = useDates();
    const open = issues.new + issues.in_progress;
    const total = statuses.reduce((sum, status) => sum + issues[status], 0);
    const share = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0);

    return (
        <AppLayout title={t('Manage')} breadcrumbs={[{ label: t('Manage') }, { label: t('Overview') }]}>
            <ManageHeader current="overview">
                <p className="text-[15px] text-neutral-600">
                    {t('How :site is doing across every project.', { site: name })}
                </p>
            </ManageHeader>

            <div className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4" aria-label={t('At a glance')}>
                    <StatCard icon={Users} value={accounts.active} label={t('Active accounts')} href="/manage/users" />
                    <StatCard icon={FolderKanban} value={projectTotal} label={t('Projects')} href="/projects" />
                    <StatCard icon={CircleDot} value={open} label={t('Open issues')} />
                    <StatCard
                        icon={UserRoundX}
                        value={issues.unassigned}
                        label={t('Open issues nobody is on')}
                        highlight={issues.unassigned > 0}
                    />
                </section>

                <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="flex min-w-0 flex-col gap-8">
                        <Card
                            title={t('Issues across the site')}
                            aside={
                                <span className="text-sm text-neutral-500 tabular-nums">
                                    {t(':count reported this week', { count: String(issues.recent) })}
                                </span>
                            }
                        >
                            <div className="flex flex-col gap-5 px-5 py-5 sm:px-6">
                                <ProgressBar
                                    className="h-3"
                                    label={t(':count issues by status', { count: String(total) })}
                                    segments={statuses.map((status) => ({
                                        key: status,
                                        value: issues[status],
                                        className: statusDots[status],
                                        title: `${labels.status(status)}: ${issues[status]}`,
                                    }))}
                                />
                                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
                                    {statuses.map((status) => (
                                        <div key={status}>
                                            <dt className="flex items-center gap-2 text-sm text-neutral-500">
                                                <span
                                                    aria-hidden
                                                    className={`size-2 rounded-full ${statusDots[status]}`}
                                                />
                                                {labels.status(status)}
                                            </dt>
                                            <dd className="mt-1 flex items-baseline gap-1.5">
                                                <span className="text-xl font-semibold text-neutral-950 tabular-nums">
                                                    {issues[status]}
                                                </span>
                                                <span className="text-xs text-neutral-400 tabular-nums">
                                                    {share(issues[status])}%
                                                </span>
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                                {issues.urgent > 0 && (
                                    <p className="flex items-center gap-2.5 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-800 ring-1 ring-red-100">
                                        <Siren className="size-4 shrink-0" aria-hidden />
                                        {t(':count urgent issues are still open.', { count: String(issues.urgent) })}
                                    </p>
                                )}
                            </div>
                        </Card>

                        <Card
                            title={t('Most active projects')}
                            aside={
                                projectTotal > projects.length && (
                                    <Link
                                        href="/projects"
                                        className="text-sm font-medium text-brand-700 hover:text-brand-900"
                                    >
                                        {t('All :count projects', { count: String(projectTotal) })}
                                    </Link>
                                )
                            }
                        >
                            {projects.length === 0 ? (
                                <p className="px-6 py-10 text-center text-sm text-neutral-500">
                                    {t('No projects yet')}
                                </p>
                            ) : (
                                <ul className="divide-y divide-neutral-100">
                                    {projects.map((project) => (
                                        <li key={project.id}>
                                            <Link
                                                href={`/projects/${project.key}`}
                                                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 px-5 py-3.5 transition hover:bg-neutral-50/70 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:px-6"
                                            >
                                                <span className="flex min-w-0 items-center gap-3">
                                                    <KeyBadge>{project.key}</KeyBadge>
                                                    <span className="min-w-0">
                                                        <span className="block truncate font-medium text-neutral-900">
                                                            {project.name}
                                                        </span>
                                                        <span className="block truncate text-xs text-neutral-500">
                                                            {t(':count members', {
                                                                count: String(project.members.length),
                                                            })}
                                                            {project.last_activity &&
                                                                ` · ${t('Active :when', { when: dates.ago(project.last_activity) })}`}
                                                        </span>
                                                    </span>
                                                </span>
                                                <ProjectProgress
                                                    project={project}
                                                    className="max-sm:col-span-2 max-sm:row-start-2"
                                                />
                                                <ChevronRight
                                                    className="size-4 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600"
                                                    aria-hidden
                                                />
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Card>
                    </div>

                    <div className="flex min-w-0 flex-col gap-8">
                        <Card
                            title={t('Accounts')}
                            aside={
                                accounts.recent > 0 && (
                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-100">
                                        {t('+:count this week', { count: String(accounts.recent) })}
                                    </span>
                                )
                            }
                        >
                            <ul className="divide-y divide-neutral-100">
                                <Tally
                                    icon={UserRound}
                                    label={t('Can sign in')}
                                    value={accounts.active}
                                    tone="text-emerald-500"
                                />
                                <Tally
                                    icon={ShieldCheck}
                                    label={t('Administrators')}
                                    value={accounts.admins}
                                    tone="text-brand-500"
                                />
                                <Tally
                                    icon={KeyRound}
                                    label={t('Use single sign-on')}
                                    value={accounts.single_sign_on}
                                />
                                <Tally
                                    icon={UserRoundX}
                                    label={t('Turned off')}
                                    value={accounts.disabled}
                                    tone="text-red-400"
                                />
                            </ul>
                        </Card>

                        <Card
                            title={t('Newest accounts')}
                            aside={
                                <Link
                                    href="/manage/users"
                                    className="text-sm font-medium text-brand-700 hover:text-brand-900"
                                >
                                    {t('All users')}
                                </Link>
                            }
                        >
                            <ul className="divide-y divide-neutral-100">
                                {newest.map((account) => (
                                    <li key={account.id}>
                                        <Link
                                            href={`/manage/users/${account.id}/edit`}
                                            className="flex items-center gap-3 px-5 py-3 transition hover:bg-neutral-50/70 sm:px-6"
                                        >
                                            <Avatar
                                                name={account.name}
                                                size="sm"
                                                className={account.disabled ? 'opacity-40 grayscale' : ''}
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="flex items-center gap-1.5">
                                                    <span className="truncate text-sm font-medium text-neutral-900">
                                                        {account.name}
                                                    </span>
                                                    {account.is_admin && (
                                                        <ShieldCheck
                                                            className="size-3.5 shrink-0 text-brand-500"
                                                            aria-label={t('Administrator')}
                                                        />
                                                    )}
                                                </span>
                                                <span className="block truncate text-xs text-neutral-500">
                                                    {account.email}
                                                </span>
                                            </span>
                                            <time
                                                dateTime={account.created_at}
                                                title={dates.full(account.created_at)}
                                                className="shrink-0 text-xs text-neutral-400"
                                            >
                                                {dates.ago(account.created_at)}
                                            </time>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
