import { useTrans } from '../lib/i18n';
import type { Account } from '../types/account';
import SettingRow from './SettingRow';
import SettingsSection from './SettingsSection';
import Switch from './Switch';
import TextField from './TextField';

interface Props {
    /** The account being changed; left out when creating one. */
    account?: Account;
    /** Administrators can't take away their own access, so those switches stay on for them. */
    isSelf?: boolean;
    errors: Record<string, string>;
}

/** Every field of an account on the Manage pages, grouped the same way for creating and changing one. */
export default function AccountSections({ account, isSelf = false, errors }: Props) {
    const t = useTrans();
    const lockedHint = t("You can't change this for your own account.");

    return (
        <>
            <SettingsSection
                title={t('Account')}
                description={t('The name people see on issues, and the email address used to sign in.')}
            >
                <TextField
                    label={t('Name')}
                    name="name"
                    required
                    autoFocus={!account}
                    autoComplete="off"
                    defaultValue={account?.name}
                    error={errors.name}
                />
                <TextField
                    label={t('Email')}
                    name="email"
                    type="email"
                    required
                    autoComplete="off"
                    defaultValue={account?.email}
                    error={errors.email}
                />
            </SettingsSection>

            <SettingsSection
                title={t('Password')}
                description={
                    account
                        ? t('Leave it blank to keep the current one. A new password signs them out everywhere.')
                        : t('Share it with them privately. They can change it from their profile.')
                }
            >
                <TextField
                    label={account ? t('New password') : t('Password')}
                    name="password"
                    type="password"
                    required={!account}
                    autoComplete="new-password"
                    error={errors.password}
                />
            </SettingsSection>

            <SettingsSection
                title={t('Access')}
                description={t('What this account may do across CrabHunt. Project roles are set on each project.')}
            >
                <SettingRow
                    label={t('Administrator')}
                    hint={isSelf ? lockedHint : t('Sees the Manage menu and can create, change and turn off accounts.')}
                    error={errors.is_admin}
                >
                    {(labelId) => (
                        <>
                            <Switch
                                name="is_admin"
                                value="true"
                                defaultChecked={account?.is_admin ?? false}
                                disabled={isSelf}
                                aria-labelledby={labelId}
                            />
                            {isSelf && <input type="hidden" name="is_admin" value="true" />}
                        </>
                    )}
                </SettingRow>
                {account && (
                    <SettingRow
                        label={t('Can sign in')}
                        hint={isSelf ? lockedHint : t('Turning it off signs them out. Their issues and comments stay.')}
                        error={errors.active}
                    >
                        {(labelId) => (
                            <>
                                <Switch
                                    name="active"
                                    value="true"
                                    defaultChecked={!account.disabled}
                                    disabled={isSelf}
                                    aria-labelledby={labelId}
                                />
                                {isSelf && <input type="hidden" name="active" value="true" />}
                            </>
                        )}
                    </SettingRow>
                )}
            </SettingsSection>
        </>
    );
}
