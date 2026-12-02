import { Check, ChevronsUpDown } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { usePopover } from '../lib/popover';

export interface Option<Value extends string = string> {
    value: Value;
    label: string;
    /** Shown before the label, in the list and on the button. */
    icon?: ReactNode;
    /** A count or a short note on the right of the option. */
    meta?: ReactNode;
}

const triggers = {
    /** A form field, as wide and as tall as the inputs around it. */
    field: 'h-11 w-full rounded-lg px-3.5 text-[15px]',
    /** A filter or an inline choice that sizes to its label. */
    compact: 'h-10 rounded-lg px-3 text-sm',
    /** Beside a search box or filter tabs in a list's toolbar. */
    toolbar: 'h-9 rounded-lg px-3 text-sm',
    small: 'h-8 rounded-md px-2.5 text-[13px]',
};

interface Props<Value extends string> {
    options: Option<Value>[];
    /** Controlled: the chosen value, kept by the caller. */
    value?: Value;
    /** Uncontrolled: the value to start with, for forms that read `name`. */
    defaultValue?: Value;
    onChange?: (value: Value) => void;
    /** Sends the chosen value with the surrounding form. */
    name?: string;
    id?: string;
    label?: string;
    size?: keyof typeof triggers;
    /** Which edge of the button the list lines up with. */
    align?: 'start' | 'end';
    disabled?: boolean;
    invalid?: boolean;
    className?: string;
}

/** A list box that looks the same in every browser, with the keyboard behaviour of a native select. */
export default function Select<Value extends string>({
    options,
    value,
    defaultValue,
    onChange,
    name,
    id,
    label,
    size = 'field',
    align = 'start',
    disabled,
    invalid,
    className = '',
}: Props<Value>) {
    const [own, setOwn] = useState(defaultValue ?? options[0]?.value);
    const current = value ?? own;
    const selected = options.find((option) => option.value === current);
    const popover = usePopover();

    const choose = (next: Value) => {
        popover.close();
        if (next === current) return;
        setOwn(next);
        onChange?.(next);
    };

    return (
        <div ref={popover.root} className={`relative ${size === 'field' ? 'w-full' : 'inline-block'} ${className}`}>
            {name && <input type="hidden" name={name} value={current ?? ''} />}
            <button
                ref={popover.trigger}
                id={id}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={popover.open}
                aria-controls={popover.open ? popover.id : undefined}
                aria-label={label}
                aria-invalid={invalid || undefined}
                onClick={() => popover.setOpen((open) => !open)}
                onKeyDown={popover.onTriggerKeyDown}
                className={`flex w-full cursor-pointer items-center gap-2 border border-neutral-300 bg-white text-left text-neutral-900 shadow-xs transition outline-none hover:border-neutral-400 focus-visible:border-brand-600 focus-visible:ring-4 focus-visible:ring-brand-100 disabled:cursor-default disabled:opacity-60 aria-expanded:border-brand-600 aria-expanded:ring-4 aria-expanded:ring-brand-100 aria-invalid:border-red-500 ${triggers[size]}`}
            >
                {selected?.icon}
                <span className="min-w-0 flex-1 truncate">{selected?.label}</span>
                <ChevronsUpDown className="size-4 shrink-0 text-neutral-400" aria-hidden />
            </button>

            {popover.open && (
                <div
                    ref={popover.panel}
                    id={popover.id}
                    role="listbox"
                    aria-label={label}
                    onKeyDown={popover.onPanelKeyDown}
                    className={`absolute z-50 max-h-72 w-max max-w-[calc(100vw-2rem)] min-w-full animate-menu-in overflow-y-auto overscroll-contain rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg shadow-neutral-950/10 motion-reduce:animate-none ${
                        align === 'end' ? 'right-0' : 'left-0'
                    } ${popover.placement}`}
                >
                    {options.map((option) => {
                        const active = option.value === current;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                aria-selected={active}
                                tabIndex={-1}
                                onClick={() => choose(option.value)}
                                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm outline-none transition hover:bg-neutral-100 focus-visible:bg-neutral-100 ${
                                    active ? 'font-medium text-neutral-950' : 'text-neutral-700'
                                }`}
                            >
                                {option.icon}
                                <span className="flex-1 truncate">{option.label}</span>
                                {option.meta && (
                                    <span className="text-xs text-neutral-400 tabular-nums">{option.meta}</span>
                                )}
                                <Check
                                    className={`size-4 shrink-0 text-brand-600 ${active ? '' : 'invisible'}`}
                                    aria-hidden
                                />
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
