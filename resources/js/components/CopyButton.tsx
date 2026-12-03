import { Check, Link2, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTrans } from '../lib/i18n';

interface Props {
    /** What goes on the clipboard. */
    text: string;
    /** What the button says to screen readers and on hover, such as "Copy link". */
    label: string;
    /** What the button shows until it copies; a link by default. */
    icon?: LucideIcon;
}

/** A small button that copies text, such as a link to the page, and says so for a moment after. */
export default function CopyButton({ text, label, icon: Icon = Link2 }: Props) {
    const t = useTrans();
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) {
            return;
        }
        const timer = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    return (
        <button
            type="button"
            onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}
            title={copied ? t('Copied') : label}
            aria-label={copied ? t('Copied') : label}
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-neutral-400 transition hover:bg-white hover:text-neutral-700 hover:ring-1 hover:ring-neutral-200"
        >
            {copied ? (
                <Check className="size-3.5 text-emerald-600" aria-hidden />
            ) : (
                <Icon className="size-3.5" aria-hidden />
            )}
        </button>
    );
}
