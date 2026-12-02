import { Form, router, usePage } from '@inertiajs/react';
import { Check, CircleCheckBig, CirclePause, CirclePlay, CircleX, RotateCcw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import { useLabels } from '../lib/labels';
import { type Status, statuses } from '../types/issue';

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
    const labels = useLabels();
    const { errors } = usePage().props;
    const current = statuses.indexOf(status);

    const hints: Record<Status, string> = {
        new: t('Waiting for someone to pick it up.'),
        in_progress: t('Someone is working on a fix.'),
        resolved: t('Fixed. The reporter confirms the fix to close it.'),
        closed: t('Done. Reopen it if the problem comes back.'),
    };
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
        <section className="flex flex-col gap-5 p-5">
            <h2 className="font-semibold text-neutral-950">{t('Status')}</h2>

            <ol className="grid grid-cols-4">
                {statuses.map((step, index) => {
                    const done = index < current;
                    const here = index === current;

                    return (
                        <li key={step} className="relative flex flex-col items-center gap-2 text-center">
                            {index > 0 && (
                                <span
                                    aria-hidden
                                    className={`absolute top-3 right-1/2 left-[-50%] h-0.5 -translate-y-1/2 ${
                                        index <= current ? 'bg-brand-600' : 'bg-neutral-200'
                                    }`}
                                />
                            )}
                            <span
                                className={`relative z-10 grid size-6 place-items-center rounded-full ring-4 ring-white ${
                                    done
                                        ? 'bg-brand-600 text-white'
                                        : here
                                          ? 'bg-white text-brand-600 shadow-[inset_0_0_0_2px_var(--color-brand-600)]'
                                          : 'bg-white shadow-[inset_0_0_0_2px_var(--color-neutral-200)]'
                                }`}
                            >
                                {done && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                                {here && <span className="size-2 rounded-full bg-brand-600" />}
                            </span>
                            <span
                                aria-current={here ? 'step' : undefined}
                                className={`text-xs leading-tight ${
                                    here ? 'font-semibold text-neutral-950' : 'text-neutral-500'
                                }`}
                            >
                                {labels.status(step)}
                            </span>
                        </li>
                    );
                })}
            </ol>

            <p className="rounded-lg bg-neutral-50 px-3.5 py-2.5 text-sm leading-relaxed text-neutral-600">
                {hints[status]}
            </p>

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
