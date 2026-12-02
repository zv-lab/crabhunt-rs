import { Link, usePage } from '@inertiajs/react';
import { type Locale, locales } from '../lib/i18n';

export default function LocaleSwitcher() {
    const { locale: current } = usePage().props;

    return (
        <div className="flex items-center rounded-lg bg-neutral-100 p-0.5 text-xs font-medium">
            {(Object.keys(locales) as Locale[]).map((locale) => (
                <Link
                    key={locale}
                    href="/locale"
                    method="put"
                    data={{ locale }}
                    as="button"
                    preserveScroll
                    aria-pressed={locale === current}
                    className={`cursor-pointer rounded-md px-2 py-1 uppercase ${
                        locale === current
                            ? 'bg-white text-neutral-900 shadow-sm'
                            : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                >
                    {locale}
                </Link>
            ))}
        </div>
    );
}
