import { usePage } from '@inertiajs/react';
import en from '../lang/en.json';
import id from '../lang/id.json';

export type TranslationKey = keyof typeof en;

export const locales = { en, id } satisfies Record<string, Record<TranslationKey, string>>;

export type Locale = keyof typeof locales;

const fallback: Record<string, string> = en;

/** Translates a key into the visitor's locale, filling `:placeholders` and falling back to English, then the key. */
export function useTrans() {
    const { locale } = usePage().props;
    const messages: Record<string, string> = locales[locale] ?? en;

    return (key: TranslationKey | (string & {}), replacements: Record<string, string> = {}) =>
        Object.entries(replacements).reduce(
            (message, [name, value]) => message.replaceAll(`:${name}`, value),
            messages[key] ?? fallback[key] ?? key,
        );
}
