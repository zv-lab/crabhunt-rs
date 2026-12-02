import { usePage } from '@inertiajs/react';
import { type Locale, localeNames, locales, switchLocale } from '../lib/i18n';

/** The language toggle for pages without an account menu, such as signing in. */
export default function LocaleSwitcher() {
    const { locale: current } = usePage().props;

    return (
        <div className="flex items-center rounded-lg bg-neutral-100 p-0.5 text-xs font-medium">
            {(Object.keys(locales) as Locale[]).map((locale) => (
                <button
                    key={locale}
                    type="button"
                    onClick={() => switchLocale(locale)}
                    aria-pressed={locale === current}
                    title={localeNames[locale]}
                    className={`cursor-pointer rounded-md px-2 py-1 uppercase ${
                        locale === current
                            ? 'bg-white text-neutral-900 shadow-sm'
                            : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                >
                    {locale}
                </button>
            ))}
        </div>
    );
}
