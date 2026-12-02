import { Link, usePage } from '@inertiajs/react';
import { FolderKanban, Globe, Lock, Plus, ShieldCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import ProjectRow from '../components/ProjectRow';
import StatCard from '../components/StatCard';
import AppLayout from '../layouts/AppLayout';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { ProjectSummary } from '../types/project';

interface Props {
    projects: ProjectSummary[];
}

export default function Dashboard({ projects }: Props) {
    const { auth } = usePage().props;
    const t = useTrans();

    const count = (keep: (project: ProjectSummary) => boolean) => projects.filter(keep).length;

    return (
        <AppLayout title={t('Dashboard')}>
            <PageHeader
                title={t('Hello, :name', { name: auth.user?.name ?? '' })}
                breadcrumbs={[{ label: t('Dashboard') }]}
                actions={
                    <Link href="/projects/create" className={ui.primaryButton}>
                        <Plus className="size-4" aria-hidden />
                        {t('New project')}
                    </Link>
                }
            />

            <div className="flex flex-col gap-10 px-4 py-8 sm:px-6 lg:px-10">
                <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard icon={FolderKanban} value={projects.length} label={t('Your projects')} />
                    <StatCard
                        icon={ShieldCheck}
                        value={count((project) => project.role === 'manager')}
                        label={t('Managed by you')}
                    />
                    <StatCard
                        icon={Globe}
                        value={count((project) => project.visibility === 'public')}
                        label={t('Public')}
                    />
                    <StatCard
                        icon={Lock}
                        value={count((project) => project.visibility === 'private')}
                        label={t('Private')}
                    />
                </section>

                <section className="flex flex-col gap-5">
                    <h2 className="text-xl font-semibold tracking-tight text-neutral-950">{t('Your projects')}</h2>
                    {projects.length === 0 ? (
                        <div className={`${ui.card} flex flex-col items-center gap-4 px-6 py-14 text-center`}>
                            <FolderKanban className="size-10 text-neutral-300" aria-hidden />
                            <p className="text-neutral-600">
                                {t('Issues are coming next. Start by creating a project.')}
                            </p>
                            <Link href="/projects/create" className={ui.primaryButton}>
                                <Plus className="size-4" aria-hidden />
                                {t('New project')}
                            </Link>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {projects.map((project) => (
                                <ProjectRow key={project.id} project={project} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
