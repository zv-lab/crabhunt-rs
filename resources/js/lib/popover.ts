import { router } from '@inertiajs/react';
import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

const items = '[role^="menuitem"], [role="option"]';
const chosen = '[aria-checked="true"], [aria-selected="true"]';

/**
 * A button that opens a floating list: menus and selects share how it opens, where it lands, how
 * the keyboard moves through it and when it closes.
 */
export function usePopover<Trigger extends HTMLElement = HTMLButtonElement>() {
    const [open, setOpen] = useState(false);
    const [above, setAbove] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<Trigger>(null);
    const panel = useRef<HTMLDivElement>(null);
    const id = useId();

    const list = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(items) ?? []);

    const close = (refocus = true) => {
        setOpen(false);
        if (refocus) trigger.current?.focus();
    };

    // Opening upward when the list would run past the bottom of the screen keeps it in view.
    useLayoutEffect(() => {
        if (!open || !trigger.current || !panel.current) return setAbove(false);

        const button = trigger.current.getBoundingClientRect();
        const height = panel.current.offsetHeight;
        setAbove(button.bottom + height + 12 > window.innerHeight && button.top > height + 12);
    }, [open]);

    useEffect(() => {
        if (!open) return;

        (panel.current?.querySelector<HTMLElement>(chosen) ?? list()[0])?.focus();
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

    const onTriggerKeyDown = (event: KeyboardEvent) => {
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !open) {
            event.preventDefault();
            setOpen(true);
        }
    };

    const onPanelKeyDown = (event: KeyboardEvent) => {
        const all = list();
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
            default:
                if (event.key.length === 1 && /\S/.test(event.key)) {
                    const letter = event.key.toLowerCase();
                    const after = [...all.slice(index + 1), ...all.slice(0, index + 1)];
                    const match = after.find((item) => item.textContent?.trim().toLowerCase().startsWith(letter));
                    if (match) {
                        event.preventDefault();
                        match.focus();
                    }
                }
        }
    };

    return {
        open,
        setOpen,
        close,
        root,
        trigger,
        panel,
        id,
        /** Where the panel sits under or over its trigger. */
        placement: above ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top',
        onTriggerKeyDown,
        onPanelKeyDown,
    };
}
