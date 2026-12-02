import { Link } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { fileIcons, formatSize, kindOf } from '../lib/files';
import { useTrans } from '../lib/i18n';
import type { AttachmentFile } from '../types/attachment';
import AttachmentPreview from './AttachmentPreview';

/** Attached files as thumbnails and file cards; clicking one opens the preview. */
export default function AttachmentList({ files }: { files: AttachmentFile[] }) {
    const t = useTrans();
    const [open, setOpen] = useState<number | null>(null);

    if (files.length === 0) {
        return null;
    }

    return (
        <>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {files.map((file, index) => {
                    const kind = kindOf(file.mime);
                    const Icon = fileIcons[kind];

                    return (
                        <li
                            key={file.id}
                            className="group relative overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xs transition hover:border-brand-300 hover:shadow-md hover:shadow-brand-900/5"
                        >
                            <button
                                type="button"
                                onClick={() => setOpen(index)}
                                className="block w-full cursor-pointer text-left"
                                title={t('Preview :name', { name: file.name })}
                            >
                                {kind === 'image' ? (
                                    <img
                                        src={file.url}
                                        alt={file.name}
                                        loading="lazy"
                                        className="aspect-[4/3] w-full bg-neutral-100 object-cover"
                                    />
                                ) : (
                                    <span className="grid aspect-[4/3] w-full place-items-center bg-gradient-to-br from-neutral-50 to-neutral-100">
                                        <span className="flex flex-col items-center gap-2">
                                            <span className="grid size-11 place-items-center rounded-xl bg-white text-brand-600 shadow-xs ring-1 ring-neutral-200">
                                                <Icon className="size-5" aria-hidden />
                                            </span>
                                            <span className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                                                {file.name.split('.').pop()}
                                            </span>
                                        </span>
                                    </span>
                                )}
                                <span className="block border-t border-neutral-100 px-3 py-2">
                                    <span className="block truncate text-[13px] font-medium text-neutral-900">
                                        {file.name}
                                    </span>
                                    <span className="text-xs text-neutral-500">{formatSize(file.size)}</span>
                                </span>
                            </button>

                            {file.can_delete && (
                                <Link
                                    href={file.url}
                                    method="delete"
                                    as="button"
                                    preserveScroll
                                    onBefore={() => confirm(t('Delete :name?', { name: file.name }))}
                                    aria-label={t('Delete :name', { name: file.name })}
                                    title={t('Delete')}
                                    className="absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-lg bg-white/90 text-neutral-500 opacity-0 shadow-sm ring-1 ring-neutral-200 transition group-hover:opacity-100 hover:text-red-600 focus-visible:opacity-100"
                                >
                                    <Trash2 className="size-3.5" />
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ul>

            {open !== null && (
                <AttachmentPreview files={files} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
            )}
        </>
    );
}
