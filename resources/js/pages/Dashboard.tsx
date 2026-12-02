import { usePage } from '@inertiajs/react';
import AppLayout from '../layouts/AppLayout';
import { useTrans } from '../lib/i18n';

export default function Dashboard() {
    const { auth } = usePage().props;
    const t = useTrans();

    return (
        <AppLayout title={t('Dashboard')}>
            <h1 className="text-2xl font-semibold text-stone-900">
                {t('Hello, :name 👋', { name: auth.user?.name ?? '' })}
            </h1>
            <p className="mt-2 text-stone-600">{t('No projects yet. Projects and issues are coming next.')}</p>
        </AppLayout>
    );
}
