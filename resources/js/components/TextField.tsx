import type { InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    name: string;
    error?: string;
}

export default function TextField({ label, name, error, className = '', ...input }: Props) {
    return (
        <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-stone-700">{label}</span>
            <input
                name={name}
                className={`rounded-lg border border-stone-300 px-3 py-2 text-stone-900 shadow-xs outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 aria-invalid:border-red-500 ${className}`}
                aria-invalid={error ? true : undefined}
                {...input}
            />
            {error && <span className="text-red-600">{error}</span>}
        </label>
    );
}
