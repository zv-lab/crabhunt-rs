import { usePage } from '@inertiajs/react';

const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 24 * 3600],
    ['month', 30 * 24 * 3600],
    ['week', 7 * 24 * 3600],
    ['day', 24 * 3600],
    ['hour', 3600],
    ['minute', 60],
];

/** Dates in the visitor's language: in full, or as how long ago they were. */
export function useDates() {
    const { locale } = usePage().props;

    const full = (value: string) =>
        new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

    const ago = (value: string) => {
        const seconds = (new Date(value).getTime() - Date.now()) / 1000;
        const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
        for (const [unit, size] of units) {
            if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
        }

        return format.format(0, 'minute');
    };

    return { full, ago };
}
