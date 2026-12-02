import '../css/app.css';
import { createInertiaApp, router } from '@inertiajs/react';
import Toasts from './components/Toasts';

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#2f5ff0',
    },
    withApp: (app, { page }) => (
        <>
            {app}
            <Toasts initialLocale={page.props.locale} />
        </>
    ),
});

if (import.meta.env.DEV && typeof document !== 'undefined') {
    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
