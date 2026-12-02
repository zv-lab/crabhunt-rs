import { File as FileIcon, FileArchive, FileImage, FileText, type LucideIcon } from 'lucide-react';

export type FileKind = 'image' | 'pdf' | 'text' | 'archive' | 'other';

/** What the server accepts; it checks the contents again, so this only guides the picker. */
export const acceptedFiles =
    'image/png,image/jpeg,image/gif,image/webp,application/pdf,application/zip,.zip,.txt,.log,.json,.csv,.md';
export const maxFiles = 5;
export const maxBytes = 10 * 1024 * 1024;

export function kindOf(mime: string): FileKind {
    if (mime.startsWith('image/')) return 'image';
    if (mime === 'application/pdf') return 'pdf';
    if (mime.startsWith('text/') || mime === 'application/json') return 'text';
    if (mime === 'application/zip') return 'archive';
    return 'other';
}

export const fileIcons: Record<FileKind, LucideIcon> = {
    image: FileImage,
    pdf: FileText,
    text: FileText,
    archive: FileArchive,
    other: FileIcon,
};

export function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
