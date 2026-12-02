import { Form, Link } from '@inertiajs/react';
import AccountSections from '../../../components/AccountSections';
import FormBar from '../../../components/FormBar';
import PageHeader from '../../../components/PageHeader';
import AppLayout from '../../../layouts/AppLayout';
import { useTrans } from '../../../lib/i18n';
import { ui } from '../../../lib/ui';

export default function Create() {
    const t = useTrans();

    return (
        <AppLayout
            title={t('New account')}
            breadcrumbs={[
                { label: t('Manage'), href: '/manage' },
                { label: t('Users'), href: '/manage/users' },
                { label: t('New account') },
            ]}
        >
            <PageHeader title={t('New account')}>
                <p className="text-[15px] text-neutral-600">
                    {t('They can sign in as soon as it is created. Add them to projects from each Members tab.')}
                </p>
            </PageHeader>
            <Form action="/manage/users" method="post" className="flex flex-col gap-8 px-4 py-8 sm:px-6 lg:px-10">
                {({ errors, processing }) => (
                    <>
                        <AccountSections errors={errors} />

                        <FormBar status={t('Everything can be changed later.')}>
                            <Link href="/manage/users" className={ui.outlineButton}>
                                {t('Cancel')}
                            </Link>
                            <button type="submit" disabled={processing} className={ui.primaryButton}>
                                {t('Create account')}
                            </button>
                        </FormBar>
                    </>
                )}
            </Form>
        </AppLayout>
    );
}
