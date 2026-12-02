import { usePage } from '@inertiajs/react';
import id from '../../../lang/id.json';

// Keyed by their English text, so English needs no file of its own.
export const locales = { en: {}, id } satisfies Record<string, Record<string, string>>;

export type Locale = keyof typeof locales;

/** Translates English text into the visitor's locale, filling `:placeholders` and falling back to the text itself. */
export function useTrans() {
    const { locale } = usePage().props;
    const messages: Record<string, string> = locales[locale] ?? {};

    return (text: string, replacements: Record<string, string> = {}) =>
        Object.entries(replacements).reduce(
            (message, [name, value]) => message.replaceAll(`:${name}`, value),
            messages[text] ?? text,
        );
}
