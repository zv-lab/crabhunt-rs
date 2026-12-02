import { ChevronLeft, ChevronRight, Download, ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fileIcons, formatSize, kindOf } from '../lib/files';
import { useTrans } from '../lib/i18n';
import type { AttachmentFile } from '../types/attachment';

/** Text files are shown up to this many characters, so a huge log can't freeze the page. */
const TEXT_LIMIT = 200_000;

interface Props {
    files: AttachmentFile[];
    index: number;
    onIndex: (index: number) => void;
    onClose: () => void;
}

export default function AttachmentPreview({ files, index, onIndex, onClose }: Props) {
    const t = useTrans();
    const file = files[index];
    const kind = kindOf(file.mime);
    const many = files.length > 1;
    const step = (by: number) => onIndex((index + by + files.length) % files.length);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
            if (many && event.key === 'ArrowLeft') step(-1);
            if (many && event.key === 'ArrowRight') step(1);
        };
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);

        return () => {
            document.body.style.overflow = overflow;
            window.removeEventListener('keydown', onKey);
        };
    });

    const control =
        'grid size-9 cursor-pointer place-items-center rounded-lg text-neutral-300 transition hover:bg-white/10 hover:text-white';

    return (
        <div
            role="dialog"
            aria-modal
            aria-label={file.name}
            className="fixed inset-0 z-50 flex flex-col bg-neutral-950/90 backdrop-blur-sm"
            onClick={onClose}
        >
            <header
                className="flex items-center gap-3 border-b border-white/10 px-4 py-3 text-white sm:px-6"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{file.name}</p>
                    <p className="text-xs text-neutral-400">
                        {formatSize(file.size)}
                        {many && ` · ${index + 1} / ${files.length}`}
                    </p>
                </div>
                <a href={file.url} target="_blank" rel="noreferrer" className={control} title={t('Open in new tab')}>
                    <ExternalLink className="size-4" />
                    <span className="sr-only">{t('Open in new tab')}</span>
                </a>
                <a href={`${file.url}?download=true`} className={control} title={t('Download')}>
                    <Download className="size-4" />
                    <span className="sr-only">{t('Download')}</span>
                </a>
                <button type="button" onClick={onClose} className={control} title={t('Close')}>
                    <X className="size-5" />
                    <span className="sr-only">{t('Close')}</span>
                </button>
            </header>

            <div className="relative flex min-h-0 flex-1 items-center justify-center p-4 sm:p-8">
                {many && (
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            step(-1);
                        }}
                        className={`${control} absolute left-3 z-10 size-11 bg-black/30 sm:left-6`}
                        aria-label={t('Previous')}
                    >
                        <ChevronLeft className="size-6" />
                    </button>
                )}

                <div
                    className="flex h-full w-full max-w-6xl items-center justify-center"
                    onClick={(event) => event.stopPropagation()}
                >
                    {kind === 'image' && (
                        <img
                            key={file.id}
                            src={file.url}
                            alt={file.name}
                            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                        />
                    )}
                    {kind === 'pdf' && (
                        <iframe
                            key={file.id}
                            src={file.url}
                            title={file.name}
                            className="h-full w-full rounded-lg bg-white shadow-2xl"
                        />
                    )}
                    {kind === 'text' && <TextPreview key={file.id} file={file} />}
                    {(kind === 'archive' || kind === 'other') && (
                        <div className="flex flex-col items-center gap-4 rounded-2xl bg-white px-10 py-12 text-center shadow-2xl">
                            <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                                {(() => {
                                    const Icon = fileIcons[kind];
                                    return <Icon className="size-7" />;
                                })()}
                            </span>
                            <div>
                                <p className="font-medium text-neutral-900">{file.name}</p>
                                <p className="mt-1 text-sm text-neutral-500">{t('This file has no preview.')}</p>
                            </div>
                            <a
                                href={`${file.url}?download=true`}
                                className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                            >
                                <Download className="size-4" />
                                {t('Download')}
                            </a>
                        </div>
                    )}
                </div>

                {many && (
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            step(1);
                        }}
                        className={`${control} absolute right-3 z-10 size-11 bg-black/30 sm:right-6`}
                        aria-label={t('Next')}
                    >
                        <ChevronRight className="size-6" />
                    </button>
                )}
            </div>
        </div>
    );
}

function TextPreview({ file }: { file: AttachmentFile }) {
    const t = useTrans();
    const [text, setText] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        fetch(file.url, { signal: controller.signal })
            .then((response) => (response.ok ? response.text() : Promise.reject(new Error(response.statusText))))
            .then(setText)
            .catch((error: unknown) => {
                if (!controller.signal.aborted) {
                    console.error(error);
                    setFailed(true);
                }
            });

        return () => controller.abort();
    }, [file.url]);

    if (failed) {
        return <p className="text-sm text-neutral-300">{t("The file couldn't be loaded.")}</p>;
    }

    return (
        <div className="flex h-full w-full flex-col overflow-hidden rounded-lg bg-neutral-900 shadow-2xl ring-1 ring-white/10">
            <pre className="flex-1 overflow-auto p-5 font-mono text-[13px] leading-relaxed whitespace-pre text-neutral-200">
                {text === null ? t('Loading…') : text.slice(0, TEXT_LIMIT)}
            </pre>
            {text !== null && text.length > TEXT_LIMIT && (
                <p className="border-t border-white/10 px-5 py-2 text-xs text-neutral-400">
                    {t('Showing the start of the file. Download it to read the rest.')}
                </p>
            )}
        </div>
    );
}
