import { Eye, EyeOff } from 'lucide-react';
import { type InputHTMLAttributes, useId, useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    name: string;
    error?: string;
}

/** A labelled input; password fields get a button to show what was typed. */
export default function TextField({ label, name, error, className = '', type, id, ...input }: Props) {
    const t = useTrans();
    const fallback = useId();
    const [shown, setShown] = useState(false);
    const password = type === 'password';
    const field = id ?? fallback;

    return (
        <div className="flex flex-col gap-1.5">
            <label htmlFor={field} className={ui.label}>
                {label}
            </label>
            <div className="relative">
                <input
                    id={field}
                    name={name}
                    type={password && shown ? 'text' : type}
                    className={`${ui.input} ${password ? 'pr-11' : ''} ${className}`}
                    aria-invalid={error ? true : undefined}
                    {...input}
                />
                {password && (
                    <button
                        type="button"
                        onClick={() => setShown((shown) => !shown)}
                        aria-label={shown ? t('Hide password') : t('Show password')}
                        aria-pressed={shown}
                        className="absolute inset-y-0 right-1 my-auto grid size-9 cursor-pointer place-items-center rounded-md text-neutral-400 transition hover:text-neutral-700"
                    >
                        {shown ? (
                            <EyeOff className="size-[18px]" aria-hidden />
                        ) : (
                            <Eye className="size-[18px]" aria-hidden />
                        )}
                    </button>
                )}
            </div>
            {error && <span className={ui.error}>{error}</span>}
        </div>
    );
}
