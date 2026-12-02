import { Form, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { type Member, type Project, type Role, roles } from '../../types/project';

interface Props {
    project: Project;
    members: Member[];
    role: Role | null;
    can: { update: boolean; manageMembers: boolean };
}

const selectClass =
    'rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-orange-500';

export default function Show({ project, members, role, can }: Props) {
    const t = useTrans();
    // Changing a role or removing a member happens outside the add-member form, so its errors live on the page.
    const { errors } = usePage().props;
    const memberError = errors.member ?? errors.role;
    const roleLabels: Record<Role, string> = {
        viewer: t('Viewer'),
        reporter: t('Reporter'),
        developer: t('Developer'),
        manager: t('Manager'),
    };
    const membersUrl = `/projects/${project.key}/members`;

    return (
        <AppLayout title={`${project.key} · ${project.name}`}>
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="font-mono text-sm font-semibold text-orange-600">{project.key}</p>
                    <h1 className="text-2xl font-semibold text-stone-900">{project.name}</h1>
                    <p className="mt-1 text-sm text-stone-500">
                        {project.visibility === 'public' ? t('Public') : t('Private')}
                        {role && ` · ${t('Your role: :role', { role: roleLabels[role] })}`}
                    </p>
                </div>
                {can.update && (
                    <Link
                        href={`/projects/${project.key}/edit`}
                        className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 ring-1 ring-stone-300 hover:bg-white"
                    >
                        {t('Edit')}
                    </Link>
                )}
            </div>

            {project.description && (
                <p className="mt-4 max-w-3xl whitespace-pre-line text-stone-700">{project.description}</p>
            )}

            <section className="mt-8 rounded-xl bg-white shadow-sm ring-1 ring-stone-200">
                <h2 className="border-b border-stone-200 px-5 py-3 font-semibold text-stone-900">{t('Members')}</h2>
                {memberError && (
                    <p role="alert" className="border-b border-red-100 bg-red-50 px-5 py-2 text-sm text-red-700">
                        {memberError}
                    </p>
                )}
                <ul className="divide-y divide-stone-100">
                    {members.map((member) => (
                        <li key={member.id} className="flex items-center justify-between gap-4 px-5 py-3">
                            <div>
                                <p className="font-medium text-stone-900">{member.name}</p>
                                <p className="text-sm text-stone-500">{member.email}</p>
                            </div>
                            {can.manageMembers ? (
                                <div className="flex items-center gap-3">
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
                                        className={selectClass}
                                    >
                                        {roles.map((option) => (
                                            <option key={option} value={option}>
                                                {roleLabels[option]}
                                            </option>
                                        ))}
                                    </select>
                                    <Link
                                        href={`${membersUrl}/${member.id}`}
                                        method="delete"
                                        as="button"
                                        preserveScroll
                                        className="cursor-pointer text-sm text-red-600 hover:underline"
                                    >
                                        {t('Remove')}
                                    </Link>
                                </div>
                            ) : (
                                <span className="text-sm text-stone-600">{roleLabels[member.role]}</span>
                            )}
                        </li>
                    ))}
                </ul>

                {can.manageMembers && (
                    <Form
                        action={membersUrl}
                        method="post"
                        resetOnSuccess
                        options={{ preserveScroll: true }}
                        className="flex flex-wrap items-start gap-3 border-t border-stone-200 px-5 py-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="flex grow flex-col gap-1">
                                    <input
                                        type="email"
                                        name="email"
                                        required
                                        placeholder={t('Email of a registered user')}
                                        aria-label={t('Email')}
                                        className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm outline-none focus:border-orange-500"
                                    />
                                    {errors.email && <span className="text-sm text-red-600">{errors.email}</span>}
                                </div>
                                <select
                                    name="role"
                                    defaultValue="reporter"
                                    aria-label={t('Role')}
                                    className={selectClass}
                                >
                                    {roles.map((option) => (
                                        <option key={option} value={option}>
                                            {roleLabels[option]}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="cursor-pointer rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
                                >
                                    {t('Add member')}
                                </button>
                            </>
                        )}
                    </Form>
                )}
            </section>
        </AppLayout>
    );
}
