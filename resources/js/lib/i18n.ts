import { router, usePage } from '@inertiajs/react';
import id from '../../../lang/id.json';

// Keyed by their English text, so English needs no file of its own.
export const locales = { en: {}, id } satisfies Record<string, Record<string, string>>;

export type Locale = keyof typeof locales;

/** Translates English text into a locale, filling `:placeholders` and falling back to the text itself. */
export function translate(locale: Locale, text: string, replacements: Record<string, string> = {}) {
    const messages: Record<string, string> = locales[locale] ?? {};

    // Whole names only, so `:to` never eats the start of `:total`.
    return (messages[text] ?? text).replace(
        /:(\w+)/g,
        (placeholder, name: string) => replacements[name] ?? placeholder,
    );
}

/** Translates English text into the visitor's locale. */
export function useTrans() {
    const { locale } = usePage().props;

    return (text: string, replacements: Record<string, string> = {}) => translate(locale, text, replacements);
}

/** Each language in its own name, so people find theirs whatever the page is in. */
export const localeNames: Record<Locale, string> = { en: 'English', id: 'Bahasa Indonesia' };

/** Saves the visitor's language and reloads the page in it. */
export function switchLocale(locale: Locale) {
    router.put('/locale', { locale }, { preserveScroll: true });
}
