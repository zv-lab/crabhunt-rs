import { useTrans } from './i18n';

/** Translates a sentence with the person's name in bold, wherever the language puts it. */
export function useSentence() {
    const t = useTrans();

    return (key: string, name: string, replace: Record<string, string> = {}) => {
        const [before, after = ''] = t(key, { ...replace, name: '\u0000' }).split('\u0000');

        return (
            <>
                {before}
                <strong className="font-medium text-neutral-950">{name}</strong>
                {after}
            </>
        );
    };
}
