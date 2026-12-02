import { usePage } from '@inertiajs/react';
import { Bug } from 'lucide-react';

interface Props {
    inverted?: boolean;
}

export default function Logo({ inverted = false }: Props) {
    const { name } = usePage().props;

    return (
        <span className="flex items-center gap-2.5">
            <span
                className={`flex size-8 items-center justify-center rounded-lg shadow-sm ${
                    inverted ? 'bg-white text-brand-600' : 'bg-brand-600 text-white shadow-brand-700/30'
                }`}
            >
                <Bug className="size-[18px]" strokeWidth={2.25} aria-hidden />
            </span>
            <span
                className={`text-[17px] font-semibold tracking-tight ${inverted ? 'text-white' : 'text-neutral-950'}`}
            >
                {name}
            </span>
        </span>
    );
}
