import { Form, Link } from '@inertiajs/react';
import PageHeader from '../../components/PageHeader';
import RepositoryFields from '../../components/RepositoryFields';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';
import type { Project } from '../../types/project';

export default function Create({ project }: { project: Project }) {
    const t = useTrans();
    const base = `/projects/${project.key}/repositories`;

    return (
        <AppLayout
            title={t('Add repository')}
            breadcrumbs={[
                { label: t('Projects'), href: '/projects' },
                { label: project.key, href: `/projects/${project.key}` },
                { label: t('Code'), href: base },
                { label: t('Add repository') },
            ]}
        >
            <PageHeader title={t('Add repository')}>
                <p className="max-w-3xl text-[15px] text-neutral-600">
                    {t('Once it is added, you get a webhook to paste into the repository’s settings.')}
                </p>
            </PageHeader>
            <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-10">
                <Form action={base} method="post" className={`${ui.card} overflow-hidden`}>
                    {({ errors, processing }) => (
                        <>
                            <div className="p-5 sm:p-6">
                                <RepositoryFields errors={errors} />
                            </div>
                            <div className="flex justify-end gap-2.5 border-t border-neutral-100 bg-neutral-50/70 px-5 py-3.5 sm:px-6">
                                <Link href={base} className={ui.outlineButton}>
                                    {t('Cancel')}
                                </Link>
                                <button type="submit" disabled={processing} className={ui.primaryButton}>
                                    {t('Add repository')}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </AppLayout>
    );
}
