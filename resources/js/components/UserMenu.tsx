import { router, usePage } from '@inertiajs/react';
import { Check, ChevronDown, LogOut } from 'lucide-react';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { type Locale, localeNames, locales, switchLocale, useTrans } from '../lib/i18n';
import Avatar from './Avatar';

/** Who is signed in, with their language and the way out, behind their avatar. */
export default function UserMenu() {
    const { auth, locale: current } = usePage().props;
    const t = useTrans();
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const id = useId();

    const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? []);

    const close = (refocus = true) => {
        setOpen(false);
        if (refocus) button.current?.focus();
    };

    useEffect(() => {
        if (!open) return;

        items()[0]?.focus();
        const outside = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener('pointerdown', outside);
        const leave = router.on('start', () => setOpen(false));

        return () => {
            document.removeEventListener('pointerdown', outside);
            leave();
        };
    }, [open]);

    if (!auth.user) return null;

    const move = (event: KeyboardEvent) => {
        const all = items();
        const index = all.indexOf(document.activeElement as HTMLElement);
        const go = (next: number) => {
            event.preventDefault();
            all[(next + all.length) % all.length]?.focus();
        };

        switch (event.key) {
            case 'ArrowDown':
                return go(index + 1);
            case 'ArrowUp':
                return go(index - 1);
            case 'Home':
                return go(0);
            case 'End':
                return go(all.length - 1);
            case 'Escape':
                event.preventDefault();
                return close();
            case 'Tab':
                return close(false);
        }
    };

    const choose = (locale: Locale) => {
        close();
        if (locale !== current) switchLocale(locale);
    };

    const item =
        'flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 outline-none transition hover:bg-neutral-100 hover:text-neutral-950 focus-visible:bg-neutral-100 focus-visible:text-neutral-950';

    return (
        <div ref={root} className="relative">
            <button
                ref={button}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? id : undefined}
                aria-label={t('Account menu for :name', { name: auth.user.name })}
                onClick={() => setOpen((open) => !open)}
                onKeyDown={(event) => {
                    if (event.key === 'ArrowDown' && !open) {
                        event.preventDefault();
                        setOpen(true);
                    }
                }}
                className={`flex cursor-pointer items-center gap-2 rounded-full p-1 transition hover:bg-neutral-100 sm:pr-2.5 ${
                    open ? 'bg-neutral-100' : ''
                }`}
            >
                <Avatar name={auth.user.name} size="sm" />
                <span className="hidden max-w-40 truncate text-sm font-medium text-neutral-800 sm:block">
                    {auth.user.name}
                </span>
                <ChevronDown
                    className={`hidden size-4 text-neutral-400 transition sm:block ${open ? 'rotate-180' : ''}`}
                    aria-hidden
                />
            </button>

            {open && (
                <div
                    ref={menu}
                    id={id}
                    role="menu"
                    aria-label={t('Account')}
                    onKeyDown={move}
                    className="absolute top-full right-0 z-50 mt-2 w-72 origin-top-right animate-menu-in motion-reduce:animate-none rounded-xl border border-neutral-200 bg-white p-1.5 shadow-lg shadow-neutral-950/10"
                >
                    <div className="flex items-center gap-3 px-3 pt-2 pb-3">
                        <Avatar name={auth.user.name} />
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-neutral-950">{auth.user.name}</p>
                            <p className="truncate text-[13px] text-neutral-500">{auth.user.email}</p>
                        </div>
                    </div>

                    <div role="group" aria-label={t('Language')} className="border-t border-neutral-100 pt-1.5 pb-1">
                        <p className="px-3 pt-1 pb-1.5 text-xs font-medium text-neutral-400">{t('Language')}</p>
                        {(Object.keys(locales) as Locale[]).map((locale) => (
                            <button
                                key={locale}
                                type="button"
                                role="menuitemradio"
                                aria-checked={locale === current}
                                tabIndex={-1}
                                onClick={() => choose(locale)}
                                className={item}
                            >
                                <span className="flex-1">{localeNames[locale]}</span>
                                {locale === current && <Check className="size-4 text-brand-600" aria-hidden />}
                            </button>
                        ))}
                    </div>

                    <div className="border-t border-neutral-100 pt-1.5">
                        <button
                            type="button"
                            role="menuitem"
                            tabIndex={-1}
                            onClick={() => {
                                close(false);
                                router.post('/logout');
                            }}
                            className={`${item} hover:text-red-600 focus-visible:text-red-600`}
                        >
                            <LogOut className="size-4" strokeWidth={1.75} aria-hidden />
                            {t('Log out')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
