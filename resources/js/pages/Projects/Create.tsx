import { Form } from '@inertiajs/react';
import ProjectFields from '../../components/ProjectFields';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';

export default function Create() {
    const t = useTrans();

    return (
        <AppLayout title={t('New project')}>
            <h1 className="text-2xl font-semibold text-stone-900">{t('New project')}</h1>
            <Form
                action="/projects"
                method="post"
                className="mt-6 flex max-w-xl flex-col gap-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-stone-200"
            >
                {({ errors, processing }) => (
                    <>
                        <ProjectFields errors={errors} />
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer self-start rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-500 disabled:opacity-60"
                        >
                            {t('Create project')}
                        </button>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
