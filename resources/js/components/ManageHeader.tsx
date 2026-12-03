import { Link, usePage } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import PageHeader from './PageHeader';

interface Props {
    /** The Manage section on screen. */
    current: 'overview' | 'users' | 'plugins' | 'announcements';
    children?: ReactNode;
}

/** The header every Manage page shares: its sections, and the way to add an account from any of them. */
export default function ManageHeader({ current, children }: Props) {
    const t = useTrans();
    const { announcements } = usePage().props;

    return (
        <PageHeader
            title={t('Manage')}
            actions={
                <Link href="/manage/users/create" className={ui.primaryButton}>
                    <UserPlus className="size-4" aria-hidden />
                    {t('New account')}
                </Link>
            }
            tabs={[
                { label: t('Overview'), href: '/manage', active: current === 'overview' },
                { label: t('Users'), href: '/manage/users', active: current === 'users' },
                { label: t('Plugins'), href: '/manage/plugins', active: current === 'plugins' },
                // Only while the Announcements plugin is on.
                ...(announcements
                    ? [
                          {
                              label: t('Announcements'),
                              href: '/manage/announcements',
                              active: current === 'announcements',
                          },
                      ]
                    : []),
            ]}
        >
            {children}
        </PageHeader>
    );
}
