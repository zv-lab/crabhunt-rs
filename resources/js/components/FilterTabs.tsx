import type { ReactNode } from 'react';

interface Tab<T extends string> {
    value: T;
    label: string;
    count: number;
    icon?: ReactNode;
}

interface Props<T extends string> {
    label: string;
    tabs: Tab<T>[];
    value: T;
    onChange: (value: T) => void;
}

/** A row of tabs that narrow a list down, each with how many it holds. */
export default function FilterTabs<T extends string>({ label, tabs, value, onChange }: Props<T>) {
    return (
        <div role="tablist" aria-label={label} className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
            {tabs.map((tab) => (
                <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={value === tab.value}
                    onClick={() => onChange(tab.value)}
                    className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm whitespace-nowrap text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950 aria-selected:bg-neutral-100 aria-selected:font-medium aria-selected:text-neutral-950"
                >
                    {tab.icon}
                    {tab.label}
                    <span className="rounded-full bg-white px-1.5 text-xs text-neutral-500 tabular-nums ring-1 ring-neutral-200">
                        {tab.count}
                    </span>
                </button>
            ))}
        </div>
    );
}
