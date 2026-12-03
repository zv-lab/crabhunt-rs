import { Form } from '@inertiajs/react';
import { Copy, Eye, EyeOff, KeyRound, Unplug, Webhook } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useDates } from '../lib/dates';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import ConfirmAction from './ConfirmAction';
import CopyButton from './CopyButton';
import SettingsSection from './SettingsSection';

export interface SourceControl {
    /** Where the repository sends its push webhooks. */
    url: string;
    /** Empty until a manager connects the repository. */
    secret: string | null;
    last_push_at: string | null;
}

interface Props {
    projectKey: string;
    source: SourceControl;
}

/** Connects a repository's push webhook, so commits that mention an issue show on it. */
export default function SourceControlSettings({ projectKey, source }: Props) {
    const t = useTrans();
    const { full, ago } = useDates();
    const [revealed, setRevealed] = useState(false);
    const action = `/projects/${projectKey}/webhook-secret`;
    const example = `${projectKey}-12`;

    return (
        <SettingsSection
            title={t('Source control')}
            description={t(
                'Commits that mention :example show on that issue. A commit that says “Fixes :example” also marks it resolved, when whoever pushed it is a developer here.',
                { example },
            )}
            footer={
                source.secret && (
                    <>
                        <ConfirmAction
                            href={action}
                            method="delete"
                            title={t('Disconnect the repository?')}
                            message={t('Its pushes will be turned away. Commits already linked to issues stay.')}
                            confirmLabel={t('Disconnect')}
                            icon={Unplug}
                            preserveScroll
                            className={ui.outlineButton}
                        >
                            <Unplug className="size-4" aria-hidden />
                            {t('Disconnect')}
                        </ConfirmAction>
                        <ConfirmAction
                            href={action}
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
                    </>
                )
            }
        >
            {source.secret ? (
                <>
                    <Field label={t('Payload URL')} copy={source.url} copyLabel={t('Copy the payload URL')}>
                        {source.url}
                    </Field>

                    <Field
                        label={t('Secret')}
                        copy={source.secret}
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
                        {revealed ? source.secret : '•'.repeat(source.secret.length)}
                    </Field>

                    <div className="flex flex-col gap-1.5 text-sm leading-relaxed text-neutral-600">
                        <p>
                            {t('In your repository’s webhook settings, send push events as JSON to the payload URL.')}
                        </p>
                        <p>
                            {t(
                                'On GitHub, Gitea and Forgejo, paste the secret into Secret. On GitLab, paste it into Secret token.',
                            )}
                        </p>
                    </div>

                    <p className="flex items-center gap-2 text-sm text-neutral-500">
                        <span
                            aria-hidden
                            className={`size-2 rounded-full ${source.last_push_at ? 'bg-emerald-500' : 'bg-neutral-300'}`}
                        />
                        {source.last_push_at ? (
                            <span>
                                {t('Last push received')}{' '}
                                <time dateTime={source.last_push_at} title={full(source.last_push_at)}>
                                    {ago(source.last_push_at)}
                                </time>
                            </span>
                        ) : (
                            t('No push received yet')
                        )}
                    </p>
                </>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                            <Webhook className="size-5" strokeWidth={1.75} aria-hidden />
                        </span>
                        <div className="min-w-0">
                            <p className="font-medium text-neutral-900">{t('No repository connected')}</p>
                            <p className="text-sm text-neutral-500">
                                {t('Connecting gives you a webhook to add to GitHub, GitLab, Gitea or Forgejo.')}
                            </p>
                        </div>
                    </div>
                    <Form action={action} method="post" options={{ preserveScroll: true }}>
                        {({ processing }) => (
                            <button type="submit" disabled={processing} className={ui.primaryButton}>
                                <Webhook className="size-4" aria-hidden />
                                {t('Connect a repository')}
                            </button>
                        )}
                    </Form>
                </div>
            )}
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
