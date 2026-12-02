import { router } from '@inertiajs/react';
import { Toaster, toast } from '@yusufceng1z/ding-react';
import { useEffect, useState } from 'react';
import { type Locale, translate } from '../lib/i18n';

/** A toast the server flashed; every string in it is English for the page to translate. */
type FlashedToast = {
    type: 'success' | 'info' | 'warning' | 'error';
    title: string;
    description?: string;
    params?: Record<string, string>;
    terms?: Record<string, string>;
};

function isFlashedToast(value: unknown): value is FlashedToast {
    return typeof value === 'object' && value !== null && 'type' in value && 'title' in value;
}

/**
 * Shows the toasts handlers flash, in the reader's language.
 *
 * It lives beside the app rather than in a layout, so a toast keeps morphing in place across visits.
 */
export default function Toasts({ initialLocale }: { initialLocale: Locale }) {
    const [locale, setLocale] = useState(initialLocale);

    useEffect(() => {
        let current = initialLocale;
        const follow = (next: Locale) => {
            current = next;
            setLocale(next);
        };

        // A redirect back to the same page replaces it without a `navigate` event, so follow every update too:
        // `beforeUpdate` runs ahead of `flash`, which keeps a toast in the language just picked.
        const stopUpdate = router.on('beforeUpdate', (event) => follow(event.detail.page.props.locale));
        const stopNavigate = router.on('navigate', (event) => follow(event.detail.page.props.locale));

        const stopFlash = router.on('flash', (event) => {
            const flashed = event.detail.flash.toast;
            if (!isFlashedToast(flashed)) {
                return;
            }

            const terms = Object.fromEntries(
                Object.entries(flashed.terms ?? {}).map(([name, term]) => [name, translate(current, term)]),
            );
            const replacements = { ...flashed.params, ...terms };

            toast[flashed.type](translate(current, flashed.title, replacements), {
                description: flashed.description && translate(current, flashed.description, replacements),
            });
        });

        return () => {
            stopUpdate();
            stopNavigate();
            stopFlash();
        };
    }, [initialLocale]);

    return (
        <Toaster
            position="bottom-right"
            theme="light"
            labels={{
                region: translate(locale, 'Notifications'),
                dismiss: translate(locale, 'Dismiss notification'),
            }}
        />
    );
}
