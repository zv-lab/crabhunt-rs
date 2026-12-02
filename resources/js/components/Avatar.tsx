const colors = [
    'bg-brand-100 text-brand-700',
    'bg-amber-100 text-amber-800',
    'bg-emerald-100 text-emerald-800',
    'bg-rose-100 text-rose-800',
    'bg-violet-100 text-violet-800',
    'bg-cyan-100 text-cyan-800',
];

const sizes = {
    xs: 'size-5 text-[9px]',
    sm: 'size-8 text-xs',
    md: 'size-10 text-sm',
    lg: 'size-12 text-base',
};

function initials(name: string) {
    const words = name.trim().split(/\s+/);

    return ((words[0]?.[0] ?? '') + (words.length > 1 ? (words.at(-1)?.[0] ?? '') : '')).toUpperCase() || '?';
}

/** The same name always gets the same color, so people are easy to spot across pages. */
function colorOf(name: string) {
    let hash = 0;
    for (let index = 0; index < name.length; index++) {
        hash += name.charCodeAt(index);
    }

    return colors[hash % colors.length];
}

interface Props {
    name: string;
    size?: keyof typeof sizes;
    className?: string;
}

export default function Avatar({ name, size = 'md', className = '' }: Props) {
    return (
        <span
            title={name}
            className={`inline-flex shrink-0 items-center justify-center rounded-full font-medium ${sizes[size]} ${colorOf(name)} ${className}`}
        >
            {initials(name)}
        </span>
    );
}

export function AvatarStack({ names, max = 4 }: { names: string[]; max?: number }) {
    const hidden = names.length - max;

    return (
        <div className="flex -space-x-1">
            {names.slice(0, max).map((name, index) => (
                <Avatar key={`${name}-${index}`} name={name} size="sm" className="ring-2 ring-white" />
            ))}
            {hidden > 0 && (
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-neutral-100 text-xs font-medium text-neutral-600 ring-2 ring-white">
                    +{hidden}
                </span>
            )}
        </div>
    );
}
