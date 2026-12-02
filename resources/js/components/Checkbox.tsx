import { Check, Minus } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'children'> {
    /** Some but not all of what the box stands for is ticked, such as a few rows under "select all". */
    indeterminate?: boolean;
    /** Text beside the box; clicking it ticks the box too. */
    label?: ReactNode;
}

/**
 * A checkbox drawn by the app instead of the browser. It is a real checkbox underneath, so forms submit
 * it by `name`, and the keyboard and screen readers treat it as one.
 */
export default function Checkbox({ indeterminate = false, label, className = '', ...input }: Props) {
    const box = (
        <span className={`relative inline-grid size-[18px] shrink-0 place-items-center ${label ? '' : className}`}>
            <input
                type="checkbox"
                ref={(element) => {
                    if (element) element.indeterminate = indeterminate;
                }}
                className="peer size-full cursor-pointer appearance-none rounded-[5px] border border-neutral-300 bg-white shadow-xs transition outline-none hover:border-neutral-400 focus-visible:ring-4 focus-visible:ring-brand-100 checked:border-brand-600 checked:bg-brand-600 checked:hover:border-brand-700 checked:hover:bg-brand-700 indeterminate:border-brand-600 indeterminate:bg-brand-600 disabled:cursor-default disabled:opacity-50"
                {...input}
            />
            <Check
                aria-hidden
                strokeWidth={3}
                className="pointer-events-none absolute size-3 scale-50 text-white opacity-0 transition peer-checked:scale-100 peer-checked:opacity-100 peer-indeterminate:opacity-0"
            />
            <Minus
                aria-hidden
                strokeWidth={3}
                className="pointer-events-none absolute size-3 text-white opacity-0 transition peer-indeterminate:opacity-100"
            />
        </span>
    );

    if (!label) {
        return box;
    }

    return (
        <label className={`inline-flex cursor-pointer items-center gap-2.5 select-none ${className}`}>
            {box}
            {label}
        </label>
    );
}
