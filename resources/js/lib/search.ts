import { useEffect, useRef, useState } from 'react';

/**
 * A search box's text that runs the search once the user pauses typing, so a list keeps in step
 * without a submit button.
 */
export function useSearchAsYouType(initial: string, search: (text: string) => void) {
    const [text, setText] = useState(initial);
    const firstRender = useRef(true);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => search(text), 300);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);

    return [text, setText] as const;
}
