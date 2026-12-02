import { usePage } from '@inertiajs/react';
import AppLayout from '../layouts/AppLayout';
import { useTrans } from '../lib/i18n';

export default function Dashboard() {
    const { auth } = usePage().props;
    const t = useTrans();

    return (
        <AppLayout title={t('dashboard.title')}>
            <h1 className="text-2xl font-semibold text-stone-900">
                {t('dashboard.greeting', { name: auth.user?.name ?? '' })}
            </h1>
            <p className="mt-2 text-stone-600">{t('dashboard.empty')}</p>
        </AppLayout>
    );
}
