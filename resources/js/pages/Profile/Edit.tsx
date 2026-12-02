import { Form, usePage } from '@inertiajs/react';
import { CircleCheck } from 'lucide-react';
import Avatar from '../../components/Avatar';
import EmailNotificationsSwitch from '../../components/EmailNotificationsSwitch';
import PageHeader from '../../components/PageHeader';
import Select from '../../components/Select';
import SettingRow from '../../components/SettingRow';
import SettingsSection from '../../components/SettingsSection';
import TextField from '../../components/TextField';
import AppLayout from '../../layouts/AppLayout';
import { useDates } from '../../lib/dates';
import { type Locale, localeNames, locales, switchLocale, useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';

interface Profile {
    name: string;
    email: string;
    has_password: boolean;
    uses_sso: boolean;
    email_notifications: boolean;
    is_admin: boolean;
    created_at: string;
}

/** Each section saves on its own, so they sit apart with a rule between them. */
const block = 'py-8 first:pt-0 last:pb-0';

export default function Edit({ profile }: { profile: Profile }) {
    const { locale, sso } = usePage().props;
    const t = useTrans();
    const dates = useDates();
    const languages = (Object.keys(locales) as Locale[]).map((value) => ({ value, label: localeNames[value] }));

    return (
        <AppLayout title={t('Profile')} breadcrumbs={[{ label: t('Profile') }]}>
            <PageHeader title={t('Profile')} eyebrow={<Avatar name={profile.name} size="lg" />}>
                <p className="text-[15px] text-neutral-600">
                    {profile.is_admin ? t('Administrator') : t('Member')}
                    {' · '}
                    <span title={dates.full(profile.created_at)}>
                        {t('Joined :when', { when: dates.ago(profile.created_at) })}
                    </span>
                </p>
            </PageHeader>

            <div className="flex flex-col divide-y divide-neutral-200/80 px-4 py-8 sm:px-6 lg:px-10">
                <Form
                    action="/profile"
                    method="put"
                    setDefaultsOnSuccess
                    options={{ preserveScroll: true }}
                    className={block}
                >
                    {({ errors, processing, isDirty, recentlySuccessful }) => (
                        <SettingsSection
                            title={t('Your details')}
                            description={t('How others see you on issues, comments and member lists.')}
                            footer={
                                <>
                                    {recentlySuccessful && !isDirty && (
                                        <span className="mr-auto flex items-center gap-1.5 text-sm text-neutral-600">
                                            <CircleCheck className="size-4 text-emerald-600" aria-hidden />
                                            {t('Changes saved.')}
                                        </span>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={processing || !isDirty}
                                        className={ui.primaryButton}
                                    >
                                        {t('Save changes')}
                                    </button>
                                </>
                            }
                        >
                            <TextField
                                label={t('Name')}
                                name="name"
                                required
                                autoComplete="name"
                                defaultValue={profile.name}
                                error={errors.name}
                            />
                            <TextField
                                label={t('Email')}
                                name="email"
                                type="email"
                                required
                                autoComplete="email"
                                defaultValue={profile.email}
                                error={errors.email}
                            />
                        </SettingsSection>
                    )}
                </Form>

                {profile.has_password ? (
                    <Form
                        action="/password"
                        method="put"
                        resetOnSuccess
                        options={{ preserveScroll: true }}
                        className={block}
                    >
                        {({ errors, processing }) => (
                            <SettingsSection
                                title={t('Password')}
                                description={t('Changing it signs you out on your other devices.')}
                                footer={
                                    <button type="submit" disabled={processing} className={ui.primaryButton}>
                                        {t('Change password')}
                                    </button>
                                }
                            >
                                <TextField
                                    label={t('Current password')}
                                    name="current_password"
                                    type="password"
                                    required
                                    autoComplete="current-password"
                                    error={errors.current_password}
                                />
                                <TextField
                                    label={t('New password')}
                                    name="password"
                                    type="password"
                                    required
                                    autoComplete="new-password"
                                    error={errors.password}
                                />
                                <TextField
                                    label={t('Confirm new password')}
                                    name="password_confirmation"
                                    type="password"
                                    required
                                    autoComplete="new-password"
                                    error={errors.password_confirmation}
                                />
                            </SettingsSection>
                        )}
                    </Form>
                ) : (
                    <div className={block}>
                        <SettingsSection
                            title={t('Password')}
                            description={t('Changing it signs you out on your other devices.')}
                        >
                            <p className="text-sm text-neutral-600">
                                {t('You sign in with :provider, so CrabHunt keeps no password for you.', {
                                    provider: sso?.name ?? t('single sign-on'),
                                })}
                            </p>
                        </SettingsSection>
                    </div>
                )}

                <div className={block}>
                    <SettingsSection
                        title={t('Preferences')}
                        description={t('Saved as soon as you change them, on every device you use.')}
                    >
                        <SettingRow label={t('Language')} hint={t('For the interface and the emails you get.')}>
                            {() => (
                                <Select
                                    label={t('Language')}
                                    size="compact"
                                    align="end"
                                    value={locale}
                                    onChange={(value) => value !== locale && switchLocale(value)}
                                    options={languages}
                                    className="w-44"
                                />
                            )}
                        </SettingRow>
                        <SettingRow
                            label={t('Email me as well')}
                            hint={t('Get a copy of each notification at :email.', { email: profile.email })}
                        >
                            {(labelId) => (
                                <EmailNotificationsSwitch enabled={profile.email_notifications} labelledBy={labelId} />
                            )}
                        </SettingRow>
                    </SettingsSection>
                </div>
            </div>
        </AppLayout>
    );
}
