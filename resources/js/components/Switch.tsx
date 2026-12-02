import type { InputHTMLAttributes } from 'react';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'>;

/** An on/off switch. It is a checkbox underneath, so a form submits it by `name` like any other field. */
export default function Switch({ className = '', ...input }: Props) {
    return (
        <span className={`relative inline-flex h-6 w-11 shrink-0 ${className}`}>
            <input
                type="checkbox"
                role="switch"
                className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-full opacity-0 disabled:cursor-default"
                {...input}
            />
            <span
                aria-hidden
                className="absolute inset-0 rounded-full bg-neutral-300 transition peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-100 peer-disabled:opacity-50"
            />
            <span
                aria-hidden
                className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition peer-checked:translate-x-5"
            />
        </span>
    );
}
