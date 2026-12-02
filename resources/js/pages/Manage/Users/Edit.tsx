import { Form, Link } from '@inertiajs/react';
import AccountSections from '../../../components/AccountSections';
import Avatar from '../../../components/Avatar';
import FormBar from '../../../components/FormBar';
import PageHeader from '../../../components/PageHeader';
import AppLayout from '../../../layouts/AppLayout';
import { useDates } from '../../../lib/dates';
import { useTrans } from '../../../lib/i18n';
import { ui } from '../../../lib/ui';
import type { Account } from '../../../types/account';

interface Props {
    account: Account;
    is_self: boolean;
}

export default function Edit({ account, is_self: isSelf }: Props) {
    const t = useTrans();
    const dates = useDates();

    return (
        <AppLayout
            title={account.name}
            breadcrumbs={[{ label: t('Manage'), href: '/manage/users' }, { label: account.name }]}
        >
            <PageHeader title={account.name} eyebrow={<Avatar name={account.name} size="lg" />}>
                <p className="text-[15px] text-neutral-600">
                    {account.email}
                    {' · '}
                    <span title={dates.full(account.created_at)}>
                        {t('Joined :when', { when: dates.ago(account.created_at) })}
                    </span>
                    {account.uses_sso && ` · ${t('Also signs in with single sign-on')}`}
                </p>
            </PageHeader>
            <Form
                action={`/manage/users/${account.id}`}
                method="put"
                className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10"
            >
                {({ errors, processing, isDirty }) => (
                    <>
                        <AccountSections account={account} isSelf={isSelf} errors={errors} />

                        <FormBar
                            status={
                                isDirty ? (
                                    <>
                                        <span aria-hidden className="size-2 rounded-full bg-amber-500" />
                                        {t('You have unsaved changes.')}
                                    </>
                                ) : (
                                    t('No unsaved changes.')
                                )
                            }
                        >
                            <Link href="/manage/users" className={ui.outlineButton}>
                                {t('Cancel')}
                            </Link>
                            <button type="submit" disabled={processing || !isDirty} className={ui.primaryButton}>
                                {t('Save changes')}
                            </button>
                        </FormBar>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
