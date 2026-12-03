import { Copy, Eye, EyeOff, KeyRound } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { Repository, Webhook } from '../types/source';
import ConfirmAction from './ConfirmAction';
import CopyButton from './CopyButton';
import SettingsSection from './SettingsSection';

interface Props {
    projectKey: string;
    repository: Repository;
    webhook: Webhook;
}

/** The webhook to add to the repository's host, so pushed commits arrive as they happen. */
export default function WebhookSetup({ projectKey, repository, webhook }: Props) {
    const t = useTrans();
    const { full, ago } = useDates();
    const [revealed, setRevealed] = useState(false);

    return (
        <SettingsSection
            title={t('Webhook')}
            description={t(
                'Pushed commits arrive as they happen. A commit that says “Fixes :example” resolves that issue, when whoever pushed it may.',
                { example: `${projectKey}-12` },
            )}
            footer={
                <ConfirmAction
                    href={`/projects/${projectKey}/repositories/${repository.id}/webhook-secret`}
                    method="post"
                    tone="confirm"
                    title={t('Make a new secret?')}
                    message={t(
                        'The current secret stops working at once, so pushes fail until you paste the new one into the webhook.',
                    )}
                    confirmLabel={t('Make a new secret')}
                    icon={KeyRound}
                    preserveScroll
                    className={ui.outlineButton}
                >
                    <KeyRound className="size-4" aria-hidden />
                    {t('Make a new secret')}
                </ConfirmAction>
            }
        >
            <Field label={t('Payload URL')} copy={webhook.url} copyLabel={t('Copy the payload URL')}>
                {webhook.url}
            </Field>

            {webhook.secret && (
                <Field
                    label={t('Secret')}
                    copy={webhook.secret}
                    copyLabel={t('Copy the secret')}
                    extra={
                        <button
                            type="button"
                            onClick={() => setRevealed((revealed) => !revealed)}
                            aria-label={revealed ? t('Hide the secret') : t('Show the secret')}
                            title={revealed ? t('Hide the secret') : t('Show the secret')}
                            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition hover:bg-white hover:text-neutral-700 hover:ring-1 hover:ring-neutral-200"
                        >
                            {revealed ? (
                                <EyeOff className="size-3.5" aria-hidden />
                            ) : (
                                <Eye className="size-3.5" aria-hidden />
                            )}
                        </button>
                    }
                >
                    {revealed ? webhook.secret : '•'.repeat(webhook.secret.length)}
                </Field>
            )}

            <div className="flex flex-col gap-1.5 text-sm leading-relaxed text-neutral-600">
                <p>{t('In your repository’s webhook settings, send push events as JSON to the payload URL.')}</p>
                <p>
                    {t(
                        'On GitHub, Gitea and Forgejo, paste the secret into Secret. On GitLab, paste it into Secret token.',
                    )}
                </p>
            </div>

            <p className="flex items-center gap-2 text-sm text-neutral-500">
                <span
                    aria-hidden
                    className={`size-2 rounded-full ${repository.last_push_at ? 'bg-emerald-500' : 'bg-neutral-300'}`}
                />
                {repository.last_push_at ? (
                    <span>
                        {t('Last push received')}{' '}
                        <time dateTime={repository.last_push_at} title={full(repository.last_push_at)}>
                            {ago(repository.last_push_at)}
                        </time>
                    </span>
                ) : (
                    t('No push received yet')
                )}
            </p>
        </SettingsSection>
    );
}

interface FieldProps {
    label: string;
    copy: string;
    copyLabel: string;
    extra?: ReactNode;
    children: ReactNode;
}

/** A value to copy into the source host, such as the payload URL. */
function Field({ label, copy, copyLabel, extra, children }: FieldProps) {
    return (
        <div className="flex flex-col gap-1.5">
            <span className={ui.label}>{label}</span>
            <div className="flex min-h-11 items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-2 pl-3.5">
                <code className="min-w-0 flex-1 font-mono text-[13px] break-all text-neutral-800">{children}</code>
                {extra}
                <CopyButton text={copy} label={copyLabel} icon={Copy} />
            </div>
        </div>
    );
}
