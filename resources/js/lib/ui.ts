/** Class names shared by every page, so buttons and fields look the same everywhere. */
export const ui = {
    primaryButton:
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm shadow-brand-600/20 hover:bg-brand-700 disabled:cursor-default disabled:opacity-60',
    outlineButton:
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-brand-600 bg-white px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50',
    dangerButton:
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700',
    iconButton:
        'inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-neutral-800 hover:bg-neutral-100',
    input: 'w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-100 aria-invalid:border-red-500',
    select: 'cursor-pointer rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-100',
    card: 'rounded-2xl border border-neutral-200 bg-white',
    label: 'text-sm font-medium text-neutral-800',
    error: 'text-sm text-red-600',
};
