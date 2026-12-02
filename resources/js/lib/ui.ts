/** Class names shared by every page, so buttons and fields look the same everywhere. */
export const ui = {
    primaryButton:
        'inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-600 px-4.5 text-sm font-medium text-white shadow-sm shadow-brand-700/25 transition hover:bg-brand-700 active:scale-[0.98] disabled:cursor-default disabled:opacity-60',
    outlineButton:
        'inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 shadow-xs transition hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.98] disabled:cursor-default disabled:opacity-60',
    dangerButton:
        'inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white shadow-sm shadow-red-700/20 transition hover:bg-red-700 active:scale-[0.98] disabled:cursor-default disabled:opacity-60',
    /** A compact button for toolbars, such as the actions on picked rows. */
    smallButton:
        'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 text-[13px] font-medium text-neutral-700 shadow-xs transition hover:border-neutral-300 hover:text-neutral-950 disabled:cursor-default disabled:opacity-60',
    iconButton:
        'inline-flex size-10 cursor-pointer items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 shadow-xs transition hover:border-neutral-300 hover:text-neutral-950',
    input: 'h-11 w-full rounded-lg border border-neutral-300 bg-white px-3.5 text-[15px] text-neutral-900 shadow-xs transition outline-none placeholder:text-neutral-400 hover:border-neutral-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 aria-invalid:border-red-500 aria-invalid:focus:ring-red-100',
    textarea:
        'w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-neutral-900 shadow-xs transition outline-none placeholder:text-neutral-400 hover:border-neutral-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-100',
    card: 'rounded-2xl border border-neutral-200 bg-white shadow-xs',
    /** A writing box with its tools inside one border, for comments and descriptions. */
    composer:
        'min-w-0 flex-1 overflow-hidden rounded-xl border border-neutral-300 bg-white shadow-xs transition focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 data-dragging:border-brand-500 data-dragging:bg-brand-50/40',
    link: 'font-medium break-words text-brand-700 underline decoration-brand-200 underline-offset-2 transition hover:decoration-brand-600',
    label: 'text-sm font-medium text-neutral-700',
    error: 'text-[13px] text-red-600',
    hint: 'text-[13px] text-neutral-500',
    kbd: 'rounded border border-neutral-200 bg-white px-1.5 font-sans text-[11px] font-medium text-neutral-600 shadow-xs',
};
