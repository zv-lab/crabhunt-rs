import { usePage } from '@inertiajs/react';

interface Props {
    inverted?: boolean;
}

/** Ferris, Rust's crab, out hunting bugs; the same picture is the favicon. */
export default function Logo({ inverted = false }: Props) {
    const { name } = usePage().props;

    return (
        <span className="flex items-center gap-2.5">
            <img src="/crabhunt.svg" alt="" className="h-8 w-auto drop-shadow-sm" />
            <span
                className={`text-[17px] font-semibold tracking-tight ${inverted ? 'text-white' : 'text-neutral-950'}`}
            >
                {name}
            </span>
        </span>
    );
}
