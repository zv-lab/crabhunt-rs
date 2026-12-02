import { Paperclip, X } from 'lucide-react';
import { type DragEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { fileIcons, formatSize, kindOf, acceptedFiles, maxBytes, maxFiles } from '../lib/files';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';

interface Props {
    /** The form's errors; any key starting with `attachments` is shown here. */
    errors: Record<string, string>;
    /**
     * A toolbar under a text box instead of a drop zone: files can be dropped anywhere on the
     * surrounding form, and `actions` sit at the toolbar's end.
     */
    compact?: boolean;
    actions?: ReactNode;
}

/** A drop zone that keeps the chosen files in a real file input, so a plain form submits them. */
export default function AttachmentInput({ errors, compact = false, actions }: Props) {
    const t = useTrans();
    const input = useRef<HTMLInputElement>(null);
    const [files, setFiles] = useState<File[]>([]);
    const [dragging, setDragging] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);

    const previews = useMemo(
        () => files.map((file) => (file.type.startsWith('image/') ? URL.createObjectURL(file) : null)),
        [files],
    );
    useEffect(() => () => previews.forEach((url) => url && URL.revokeObjectURL(url)), [previews]);

    useEffect(() => {
        if (!input.current) return;
        const transfer = new DataTransfer();
        files.forEach((file) => transfer.items.add(file));
        input.current.files = transfer.files;
    }, [files]);

    const add = (picked: FileList | null) => {
        if (!picked) return;
        const fitting = Array.from(picked).filter((file) => file.size <= maxBytes);
        const next = [...files, ...fitting].slice(0, maxFiles);
        setNotice(
            fitting.length < picked.length
                ? t('Files over 10 MB were left out.')
                : files.length + fitting.length > maxFiles
                  ? t('Up to :count files per upload.', { count: String(maxFiles) })
                  : null,
        );
        setFiles(next);
    };

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        add(event.dataTransfer.files);
    };

    const latest = useRef(add);
    latest.current = add;

    // A compact input sits under a text box, so the whole form takes the drop.
    useEffect(() => {
        const form = compact ? input.current?.form : null;
        if (!form) return;

        const over = (event: globalThis.DragEvent) => {
            if (!event.dataTransfer?.types.includes('Files')) return;
            event.preventDefault();
            form.dataset.dragging = '';
        };
        const leave = (event: globalThis.DragEvent) => {
            if (!form.contains(event.relatedTarget as Node)) delete form.dataset.dragging;
        };
        const drop = (event: globalThis.DragEvent) => {
            if (!event.dataTransfer?.files.length) return;
            event.preventDefault();
            delete form.dataset.dragging;
            latest.current(event.dataTransfer.files);
        };
        form.addEventListener('dragover', over);
        form.addEventListener('dragleave', leave);
        form.addEventListener('drop', drop);

        return () => {
            form.removeEventListener('dragover', over);
            form.removeEventListener('dragleave', leave);
            form.removeEventListener('drop', drop);
        };
    }, [compact]);

    const chosen = (
        <>
            {files.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                    {files.map((file, index) => {
                        const Icon = fileIcons[kindOf(file.type)];
                        const preview = previews[index];

                        return (
                            <li
                                key={`${file.name}-${file.size}-${file.lastModified}`}
                                className="flex max-w-[260px] items-center gap-2.5 rounded-lg border border-neutral-200 bg-white py-1.5 pr-1.5 pl-1.5 shadow-xs"
                            >
                                {preview ? (
                                    <img src={preview} alt="" className="size-9 shrink-0 rounded-md object-cover" />
                                ) : (
                                    <span className="grid size-9 shrink-0 place-items-center rounded-md bg-neutral-100 text-neutral-500">
                                        <Icon className="size-4" aria-hidden />
                                    </span>
                                )}
                                <span className="min-w-0 flex-1 leading-tight">
                                    <span className="block truncate text-[13px] font-medium text-neutral-900">
                                        {file.name}
                                    </span>
                                    <span className="text-xs text-neutral-500">{formatSize(file.size)}</span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setFiles(files.filter((_, kept) => kept !== index))}
                                    aria-label={t('Remove :name', { name: file.name })}
                                    className="cursor-pointer rounded-md p-1 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-800"
                                >
                                    <X className="size-3.5" />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </>
    );

    const error = Object.entries(errors).find(([key]) => key.startsWith('attachments'))?.[1];

    return (
        <div className={compact ? 'flex flex-col' : 'flex flex-col gap-2'}>
            <input
                ref={input}
                type="file"
                name="attachments[]"
                multiple
                accept={acceptedFiles}
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                // The effect writes the kept files back, so the input never holds what was left out.
                onChange={(event) => add(event.target.files)}
            />

            {compact ? (
                <>
                    {files.length > 0 && <div className="px-3 pt-1">{chosen}</div>}
                    <div className="flex items-center gap-2 px-2 pt-1 pb-2">
                        <button
                            type="button"
                            onClick={() => input.current?.click()}
                            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-sm text-neutral-600 transition hover:bg-neutral-100 hover:text-neutral-950"
                        >
                            <Paperclip className="size-4" aria-hidden />
                            {t('Attach files')}
                        </button>
                        <span className="hidden flex-1 text-xs text-neutral-400 sm:block">
                            {t('or drop them here')}
                        </span>
                        <div className="ml-auto flex items-center gap-2">{actions}</div>
                    </div>
                    {(notice || error) && (
                        <div className="flex flex-col gap-1 px-4 pb-3">
                            {notice && <span className="text-xs text-amber-700">{notice}</span>}
                            {error && <span className={ui.error}>{error}</span>}
                        </div>
                    )}
                </>
            ) : (
                <>
                    <button
                        type="button"
                        onClick={() => input.current?.click()}
                        onDragOver={(event) => {
                            event.preventDefault();
                            setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={onDrop}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border border-dashed px-4 py-4 text-left transition ${
                            dragging
                                ? 'border-brand-500 bg-brand-50 text-brand-800'
                                : 'border-neutral-300 bg-neutral-50/60 text-neutral-600 hover:border-brand-400 hover:bg-brand-50/40'
                        }`}
                    >
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand-600 shadow-xs ring-1 ring-neutral-200">
                            <Paperclip className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0 text-sm">
                            <span className="font-medium text-neutral-900">{t('Attach files')}</span>{' '}
                            <span className="text-neutral-500">{t('or drop them here')}</span>
                            <span className="mt-0.5 block text-xs text-neutral-500">
                                {t('Images, PDFs, zip archives and text logs, up to 10 MB each.')}
                            </span>
                        </span>
                    </button>

                    {chosen}
                    {notice && <span className="text-xs text-amber-700">{notice}</span>}
                    {error && <span className={ui.error}>{error}</span>}
                </>
            )}
        </div>
    );
}
