import { useTrans } from '../lib/i18n';
import { hostNames } from '../lib/source';
import { ui } from '../lib/ui';
import type { Host, Repository } from '../types/source';
import Select from './Select';
import SettingRow from './SettingRow';
import Switch from './Switch';
import TextField from './TextField';

interface Props {
    repository?: Repository;
    /** Whether the repository holds an access token already. */
    hasToken?: boolean;
    errors: Partial<Record<string, string>>;
}

/** What a repository is and where it lives, for the forms that add and change one. */
export default function RepositoryFields({ repository, hasToken = false, errors }: Props) {
    const t = useTrans();
    const hosts = (Object.keys(hostNames) as Host[]).map((host) => ({ value: host, label: hostNames[host] }));

    return (
        <div className="grid gap-5 sm:grid-cols-6">
            <div className="sm:col-span-4">
                <TextField
                    label={t('Name')}
                    name="name"
                    required
                    maxLength={80}
                    defaultValue={repository?.name}
                    placeholder="crabhunt-api"
                    error={errors.name}
                />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
                <span className={ui.label}>{t('Host')}</span>
                <Select name="host" label={t('Host')} defaultValue={repository?.host ?? 'github'} options={hosts} />
                {errors.host && <span className={ui.error}>{errors.host}</span>}
            </div>

            <div className="flex flex-col gap-1 sm:col-span-6">
                <TextField
                    label={t('Repository URL')}
                    name="url"
                    type="url"
                    required
                    maxLength={255}
                    defaultValue={repository?.url}
                    placeholder="https://github.com/owner/name"
                    error={errors.url}
                />
                {!errors.url && <span className={ui.hint}>{t('The repository’s page on its host.')}</span>}
            </div>

            <div className="flex flex-col gap-1 sm:col-span-6">
                <TextField
                    label={t('Branches')}
                    name="branches"
                    required
                    maxLength={255}
                    defaultValue={repository?.branches ?? 'main'}
                    placeholder="main, release/*"
                    error={errors.branches}
                />
                {!errors.branches && (
                    <span className={ui.hint}>
                        {t('Commits on these branches are kept. Separate them with commas; * keeps every branch.')}
                    </span>
                )}
            </div>

            <div className="flex flex-col gap-1 sm:col-span-6">
                <TextField
                    label={t('Access token')}
                    name="access_token"
                    type="password"
                    autoComplete="off"
                    maxLength={255}
                    placeholder={hasToken ? t('Saved; type a new one to replace it') : undefined}
                    error={errors.access_token}
                />
                {!errors.access_token && (
                    <span className={ui.hint}>
                        {t('Only needed to import the history of a private repository. It only has to read code.')}
                    </span>
                )}
            </div>

            {hasToken && (
                <div className="sm:col-span-6">
                    <SettingRow label={t('Forget the saved token')}>
                        {(labelId) => <Switch name="forget_token" value="true" aria-labelledby={labelId} />}
                    </SettingRow>
                </div>
            )}
        </div>
    );
}
