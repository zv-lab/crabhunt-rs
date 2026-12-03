import AnnouncementList from '../../components/AnnouncementList';
import ManageHeader from '../../components/ManageHeader';
import AppLayout from '../../layouts/AppLayout';
import { useTrans } from '../../lib/i18n';
import type { AnnouncementRow } from '../../types/announcement';

export default function Announcements({ announcements }: { announcements: AnnouncementRow[] }) {
    const t = useTrans();

    return (
        <AppLayout
            title={t('Announcements')}
            breadcrumbs={[{ label: t('Manage'), href: '/manage' }, { label: t('Announcements') }]}
        >
            <ManageHeader current="announcements">
                <p className="max-w-3xl text-[15px] text-neutral-600">
                    {t('Banners at the top of the pages, for every project or one, shown to the roles you choose.')}
                </p>
            </ManageHeader>

            <div className="px-4 py-8 sm:px-6 lg:px-10">
                <AnnouncementList announcements={announcements} showProject newHref="/announcements/create" />
            </div>
        </AppLayout>
    );
}
