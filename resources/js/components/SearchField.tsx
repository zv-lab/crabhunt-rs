import { Search } from 'lucide-react';

interface Props {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    /** What is searched, for screen readers. */
    label: string;
    className?: string;
}

/** A small search box for narrowing down a list on the page. */
export default function SearchField({ value, onChange, placeholder, label, className = '' }: Props) {
    return (
        <label
            className={`flex h-9 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 ${className}`}
        >
            <Search className="size-4 shrink-0 text-neutral-400" aria-hidden />
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                aria-label={label}
                className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
            />
        </label>
    );
}
