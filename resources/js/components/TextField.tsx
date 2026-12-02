import type { InputHTMLAttributes } from 'react';
import { ui } from '../lib/ui';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    name: string;
    error?: string;
}

export default function TextField({ label, name, error, className = '', ...input }: Props) {
    return (
        <label className="flex flex-col gap-1.5">
            <span className={ui.label}>{label}</span>
            <input
                name={name}
                className={`${ui.input} ${className}`}
                aria-invalid={error ? true : undefined}
                {...input}
            />
            {error && <span className={ui.error}>{error}</span>}
        </label>
    );
}
