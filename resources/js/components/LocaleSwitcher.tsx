import { Link, usePage } from '@inertiajs/react';
import { type Locale, locales } from '../lib/i18n';

export default function LocaleSwitcher() {
    const { locale: current } = usePage().props;

    return (
        <div className="flex items-center gap-1 text-xs font-medium">
            {(Object.keys(locales) as Locale[]).map((locale) => (
                <Link
                    key={locale}
                    href="/locale"
                    method="put"
                    data={{ locale }}
                    as="button"
                    preserveScroll
                    className={`cursor-pointer rounded px-1.5 py-0.5 uppercase ${
                        locale === current ? 'bg-stone-900 text-white' : 'text-stone-500 hover:text-stone-900'
                    }`}
                >
                    {locale}
                </Link>
            ))}
        </div>
    );
}
