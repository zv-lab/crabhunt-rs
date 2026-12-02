import { Form, Link, router, usePage } from '@inertiajs/react';
import { Code2, Eye, Settings, ShieldCheck, Users } from 'lucide-react';
import Avatar, { AvatarStack } from '../../components/Avatar';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/StatCard';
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

export default function Show({ project, members, role, can }: Props) {
    const t = useTrans();
    const labels = useLabels();
    const tabs = useProjectTabs(project, can.update, 'overview');
    // Changing a role or removing a member happens outside the add-member form, so its errors live on the page.
    const { errors } = usePage().props;
    const memberError = errors.member ?? errors.role;
    const membersUrl = `/projects/${project.key}/members`;

    const withRole = (...wanted: Role[]) => members.filter((member) => wanted.includes(member.role)).length;

    return (
        <AppLayout title={`${project.key} · ${project.name}`} tabs={tabs}>
            <PageHeader
                title={project.name}
                breadcrumbs={[{ label: t('Projects'), href: '/projects' }, { label: project.key }]}
                actions={
                    can.update && (
                        <Link
                            href={`/projects/${project.key}/edit`}
                            aria-label={t('Settings')}
                            title={t('Settings')}
                            className={ui.iconButton}
                        >
                            <Settings className="size-5" strokeWidth={1.75} />
                        </Link>
                    )
                }
            >
                <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
                    <AvatarStack names={members.map((member) => member.name)} />
                    <a href="#members" className="text-neutral-800 underline underline-offset-2 hover:text-brand-600">
                        {can.manageMembers ? t('Manage') : t('Members')}
                    </a>
                    <span aria-hidden>·</span>
                    <span>{labels.visibility(project.visibility)}</span>
                    {role && (
                        <>
                            <span aria-hidden>·</span>
                            <span>{t('Your role: :role', { role: labels.role(role) })}</span>
                        </>
                    )}
                </div>
            </PageHeader>

            <div className="flex flex-col gap-10 px-4 py-8 sm:px-6 lg:px-10">
                {project.description && (
                    <p className="max-w-3xl whitespace-pre-line text-neutral-700">{project.description}</p>
                )}

                <section className="flex flex-col gap-6">
                    <h2 className="text-xl font-semibold tracking-tight text-neutral-950">{t('Team')}</h2>
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                        <StatCard icon={Users} value={members.length} label={t('Members')} />
                        <StatCard icon={ShieldCheck} value={withRole('manager')} label={t('Managers')} />
                        <StatCard icon={Code2} value={withRole('developer')} label={t('Developers')} />
                        <StatCard
                            icon={Eye}
                            value={withRole('reporter', 'viewer')}
                            label={t('Reporters and viewers')}
                        />
                    </div>
                </section>

                <section id="members" className="flex scroll-mt-24 flex-col gap-4">
                    <h3 className="text-lg font-semibold tracking-tight text-neutral-950">{t('Members')}</h3>

                    {memberError && (
                        <p
                            role="alert"
                            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
                        >
                            {memberError}
                        </p>
                    )}

                    {members.map((member) => (
                        <div
                            key={member.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white px-5 py-4 shadow-xs transition hover:border-neutral-300 sm:px-6"
                        >
                            <div className="flex items-center gap-4">
                                <Avatar name={member.name} />
                                <div>
                                    <p className="font-medium text-neutral-900">{member.name}</p>
                                    <p className="text-sm text-neutral-500">{member.email}</p>
                                </div>
                            </div>
                            {can.manageMembers ? (
                                <div className="flex items-center gap-4">
                                    <select
                                        aria-label={t('Role')}
                                        value={member.role}
                                        onChange={(event) =>
                                            router.put(
                                                `${membersUrl}/${member.id}`,
                                                { role: event.target.value },
                                                { preserveScroll: true },
                                            )
                                        }
                                        className={ui.select}
                                    >
                                        {roles.map((option) => (
                                            <option key={option} value={option}>
                                                {labels.role(option)}
                                            </option>
                                        ))}
                                    </select>
                                    <Link
                                        href={`${membersUrl}/${member.id}`}
                                        method="delete"
                                        as="button"
                                        preserveScroll
                                        className="cursor-pointer text-sm font-medium text-red-600 hover:underline"
                                    >
                                        {t('Remove')}
                                    </Link>
                                </div>
                            ) : (
                                <span className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                                    {labels.role(member.role)}
                                </span>
                            )}
                        </div>
                    ))}

                    {can.manageMembers && (
                        <Form
                            action={membersUrl}
                            method="post"
                            resetOnSuccess
                            options={{ preserveScroll: true }}
                            className="flex flex-wrap items-start gap-3 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/60 px-5 py-4 sm:px-6"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="flex min-w-60 grow flex-col gap-1">
                                        <input
                                            type="email"
                                            name="email"
                                            required
                                            placeholder={t('Email of a registered user')}
                                            aria-label={t('Email')}
                                            className={ui.input}
                                        />
                                        {errors.email && <span className={ui.error}>{errors.email}</span>}
                                    </div>
                                    <select
                                        name="role"
                                        defaultValue="reporter"
                                        aria-label={t('Role')}
                                        className={`${ui.select} h-11`}
                                    >
                                        {roles.map((option) => (
                                            <option key={option} value={option}>
                                                {labels.role(option)}
                                            </option>
                                        ))}
                                    </select>
                                    <button type="submit" disabled={processing} className={ui.primaryButton}>
                                        {t('Add member')}
                                    </button>
                                </>
                            )}
                        </Form>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
