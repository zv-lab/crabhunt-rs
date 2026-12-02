import { Form, router, usePage } from '@inertiajs/react';
import { CircleCheckBig, CirclePause, CirclePlay, CircleX, RotateCcw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import type { Status } from '../types/issue';
import { StatusBadge } from './IssueBadges';

interface Props {
    url: string;
    status: Status;
    moves: Status[];
}

/** Moving back out of a done status reopens the issue, which needs a reason. */
const reopens = (from: Status, to: Status) =>
    (from === 'resolved' || from === 'closed') && (to === 'new' || to === 'in_progress');

export default function IssueWorkflow({ url, status, moves }: Props) {
    const t = useTrans();
    const { errors } = usePage().props;
    const [reopening, setReopening] = useState<Status | null>(null);
    const [processing, setProcessing] = useState(false);

    const actions: Record<string, { label: string; icon: typeof CirclePlay }> = {
        'new:in_progress': { label: t('Start work'), icon: CirclePlay },
        'new:closed': { label: t('Close'), icon: CircleX },
        'in_progress:resolved': { label: t('Mark resolved'), icon: CircleCheckBig },
        'in_progress:new': { label: t('Stop work'), icon: CirclePause },
        'resolved:closed': { label: t('Confirm fix'), icon: ShieldCheck },
        'resolved:in_progress': { label: t('Reopen'), icon: RotateCcw },
        'closed:new': { label: t('Reopen'), icon: RotateCcw },
    };

    const move = (to: Status) =>
        router.post(
            `${url}/status-changes`,
            { status: to },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );

    return (
        <section className="flex flex-col gap-4 p-4">
            <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-semibold tracking-wider text-neutral-500 uppercase">{t('Status')}</h2>
                <StatusBadge status={status} />
            </div>

            {moves.length > 0 && !reopening && (
                <div className="flex flex-col gap-2">
                    {moves.map((to, index) => {
                        const { label, icon: Icon } = actions[`${status}:${to}`];

                        return (
                            <button
                                key={to}
                                type="button"
                                disabled={processing}
                                onClick={() => (reopens(status, to) ? setReopening(to) : move(to))}
                                className={`${index === 0 ? ui.primaryButton : ui.outlineButton} w-full`}
                            >
                                <Icon className="size-4" aria-hidden />
                                {label}
                            </button>
                        );
                    })}
                </div>
            )}

            {reopening && (
                <Form
                    action={`${url}/status-changes`}
                    method="post"
                    transform={(data) => ({ ...data, status: reopening })}
                    options={{ preserveScroll: true }}
                    onSuccess={() => setReopening(null)}
                    className="flex flex-col gap-3"
                >
                    {({ errors: formErrors, processing: sending }) => (
                        <>
                            <label className="flex flex-col gap-1.5">
                                <span className={ui.label}>{t('Why is it being reopened?')}</span>
                                <textarea
                                    name="note"
                                    rows={3}
                                    required
                                    autoFocus
                                    placeholder={t('What still goes wrong?')}
                                    className={ui.textarea}
                                />
                                {formErrors.note && <span className={ui.error}>{formErrors.note}</span>}
                            </label>
                            <div className="flex gap-2">
                                <button type="submit" disabled={sending} className={`${ui.primaryButton} flex-1`}>
                                    <RotateCcw className="size-4" aria-hidden />
                                    {t('Reopen')}
                                </button>
                                <button type="button" onClick={() => setReopening(null)} className={ui.outlineButton}>
                                    {t('Cancel')}
                                </button>
                            </div>
                        </>
                    )}
                </Form>
            )}

            {errors.status && <p className={ui.error}>{errors.status}</p>}
        </section>
    );
}
