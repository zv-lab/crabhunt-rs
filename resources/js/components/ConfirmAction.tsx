import type { RequestPayload } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { TriangleAlert } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { type ReactNode, useId, useRef, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';

interface Props {
    /** Where the request goes once confirmed. */
    href: string;
    method?: 'delete' | 'post' | 'put';
    /** What the request sends, such as the ids picked in a list. */
    data?: RequestPayload;
    title: string;
    message?: ReactNode;
    confirmLabel: string;
    /** Text to type before the action unlocks, such as a project's key, for the gravest actions. */
    confirmText?: string;
    /** For a button that shows only an icon. */
    label?: string;
    className?: string;
    /** `danger` for what destroys something; `confirm` for what grants something, such as a permission. */
    tone?: 'danger' | 'confirm';
    icon?: LucideIcon;
    preserveScroll?: boolean;
    onSuccess?: () => void;
    children: ReactNode;
}

/** A button whose action can't be taken back, so it asks first in a dialog of the app's own. */
export default function ConfirmAction({
    href,
    method = 'delete',
    data,
    title,
    message,
    confirmLabel,
    confirmText,
    label,
    className,
    tone = 'danger',
    icon: Icon = TriangleAlert,
    preserveScroll = false,
    onSuccess,
    children,
}: Props) {
    const t = useTrans();
    const dialog = useRef<HTMLDialogElement>(null);
    const [processing, setProcessing] = useState(false);
    const [typed, setTyped] = useState('');
    const typedId = useId();
    const locked = confirmText !== undefined && typed.trim() !== confirmText;

    const confirm = () =>
        router.visit(href, {
            method,
            data,
            preserveScroll,
            onSuccess: () => onSuccess?.(),
            onStart: () => setProcessing(true),
            onFinish: () => {
                setProcessing(false);
                dialog.current?.close();
            },
        });

    return (
        <>
            <button
                type="button"
                aria-label={label}
                title={label}
                onClick={() => {
                    setTyped('');
                    dialog.current?.showModal();
                }}
                className={className}
            >
                {children}
            </button>

            <dialog
                ref={dialog}
                aria-labelledby={`${href}-title`}
                onClick={(event) => event.target === dialog.current && !processing && dialog.current?.close()}
                onCancel={(event) => processing && event.preventDefault()}
                className="m-auto w-[calc(100%-2rem)] max-w-md animate-menu-in rounded-2xl bg-white p-0 text-left shadow-2xl shadow-neutral-950/20 backdrop:bg-neutral-950/40 backdrop:backdrop-blur-[2px] motion-reduce:animate-none"
            >
                <div className="flex gap-4 p-6">
                    <span
                        className={`grid size-10 shrink-0 place-items-center rounded-full ring-1 ${
                            tone === 'danger'
                                ? 'bg-red-50 text-red-600 ring-red-100'
                                : 'bg-brand-50 text-brand-600 ring-brand-100'
                        }`}
                    >
                        <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div className="min-w-0 pt-1.5">
                        <h2 id={`${href}-title`} className="font-semibold text-neutral-950">
                            {title}
                        </h2>
                        {message && <div className="mt-1.5 text-sm leading-relaxed text-neutral-600">{message}</div>}
                        {confirmText !== undefined && (
                            <div className="mt-4 flex flex-col gap-1.5">
                                <label htmlFor={typedId} className="text-sm text-neutral-700">
                                    {t('Type :text to confirm.', { text: confirmText })}
                                </label>
                                <input
                                    id={typedId}
                                    value={typed}
                                    onChange={(event) => setTyped(event.target.value)}
                                    onKeyDown={(event) => event.key === 'Enter' && !locked && confirm()}
                                    autoComplete="off"
                                    spellCheck={false}
                                    className={`${ui.input} font-mono`}
                                />
                            </div>
                        )}
                    </div>
                </div>
                <div className="flex flex-col-reverse gap-2 rounded-b-2xl border-t border-neutral-100 bg-neutral-50/70 px-6 py-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        autoFocus
                        disabled={processing}
                        onClick={() => dialog.current?.close()}
                        className={ui.outlineButton}
                    >
                        {t('Cancel')}
                    </button>
                    <button
                        type="button"
                        disabled={processing || locked}
                        onClick={confirm}
                        className={tone === 'danger' ? ui.dangerButton : ui.primaryButton}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </dialog>
        </>
    );
}
