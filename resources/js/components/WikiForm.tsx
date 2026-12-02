import { Form, Link } from '@inertiajs/react';
import { useState } from 'react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';
import { slugify } from '../lib/wiki';
import type { AttachmentFile } from '../types/attachment';
import AttachmentInput from './AttachmentInput';
import AttachmentList from './AttachmentList';
import MarkdownEditor from './MarkdownEditor';

interface Props {
    action: string;
    method: 'post' | 'put';
    /** The page being edited; its name can't change once links point to it. */
    page?: { slug: string; title: string; body: string };
    /** A new page's name and title, such as the ones a link to a missing page asked for. */
    draft?: { slug: string; title: string };
    files?: AttachmentFile[];
    submitLabel: string;
    cancelHref: string;
}

/** Writing a wiki page: the text on the left, and how to link and attach things on the right. */
export default function WikiForm({ action, method, page, draft, files = [], submitLabel, cancelHref }: Props) {
    const t = useTrans();
    const [slug, setSlug] = useState(draft?.slug ?? '');
    // A name typed by hand, or asked for by a link, stops following the title.
    const [slugTouched, setSlugTouched] = useState(Boolean(draft?.slug));

    return (
        <Form action={action} method={method} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
            {({ errors, processing }) => (
                <>
                    <div className={`${ui.card} flex min-w-0 flex-col`}>
                        <div className="flex flex-col gap-1.5 px-6 pt-6 lg:px-8 lg:pt-7">
                            <label htmlFor="page-title" className={ui.label}>
                                {t('Title')}
                            </label>
                            <input
                                id="page-title"
                                name="title"
                                required
                                maxLength={255}
                                autoFocus
                                defaultValue={page?.title ?? draft?.title}
                                placeholder={t('Release checklist')}
                                aria-invalid={Boolean(errors.title) || undefined}
                                onChange={(event) => {
                                    if (!page && !slugTouched) setSlug(slugify(event.currentTarget.value));
                                }}
                                className={`${ui.input} text-[17px] font-medium`}
                            />
                            {errors.title && <span className={ui.error}>{errors.title}</span>}
                        </div>

                        {!page && (
                            <div className="flex flex-col gap-1.5 px-6 pt-5 lg:px-8">
                                <label htmlFor="page-slug" className={ui.label}>
                                    {t('Name')}
                                </label>
                                <input
                                    id="page-slug"
                                    name="slug"
                                    required
                                    maxLength={100}
                                    value={slug}
                                    onChange={(event) => {
                                        setSlugTouched(true);
                                        setSlug(event.currentTarget.value.toLowerCase());
                                    }}
                                    spellCheck={false}
                                    autoComplete="off"
                                    aria-invalid={Boolean(errors.slug) || undefined}
                                    className={`${ui.input} font-mono text-sm`}
                                />
                                {errors.slug ? (
                                    <span className={ui.error}>{errors.slug}</span>
                                ) : (
                                    <span className={ui.hint}>
                                        {t('Other pages link here with [[:name]]. It cannot change later.', {
                                            name: slug || 'name',
                                        })}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="flex flex-col gap-1.5 px-6 pt-5 lg:px-8">
                            <label htmlFor="page-body" className={ui.label}>
                                {t('Content')}
                            </label>
                            <div className={ui.composer}>
                                <MarkdownEditor
                                    id="page-body"
                                    name="body"
                                    required
                                    defaultValue={page?.body ?? ''}
                                    invalid={Boolean(errors.body)}
                                    minHeight="min-h-96"
                                />
                            </div>
                            {errors.body && <span className={ui.error}>{errors.body}</span>}
                        </div>

                        {page && (
                            <div className="flex flex-col gap-1.5 px-6 pt-5 lg:px-8">
                                <label htmlFor="page-summary" className={ui.label}>
                                    {t('What changed?')}
                                </label>
                                <input
                                    id="page-summary"
                                    name="summary"
                                    maxLength={255}
                                    placeholder={t('Optional, shown in the history')}
                                    className={ui.input}
                                />
                                {errors.summary && <span className={ui.error}>{errors.summary}</span>}
                            </div>
                        )}

                        <div className="flex flex-col gap-1.5 px-6 py-6 lg:px-8 lg:pb-8">
                            <span className={ui.label}>{t('Files')}</span>
                            {files.length > 0 && (
                                <div className="mb-2">
                                    <AttachmentList files={files} />
                                </div>
                            )}
                            <AttachmentInput errors={errors} />
                        </div>
                    </div>

                    <aside className={`${ui.card} lg:sticky lg:top-24`}>
                        <h2 className="px-5 pt-5 font-semibold text-neutral-950">{t('Linking')}</h2>
                        <dl className="flex flex-col gap-3 p-5 text-sm">
                            {[
                                ['[[release-checklist]]', t('A page of this project')],
                                ['[[/KEY/name]]', t('A page of another project')],
                                ['#12', t('Issue 12 of this project')],
                                ['![Diagram](flow.png)', t('An image attached below')],
                            ].map(([code, meaning]) => (
                                <div key={code} className="flex flex-col gap-1">
                                    <dt>
                                        <code className="rounded-md bg-neutral-100 px-1.5 py-0.5 font-mono text-[12.5px] text-neutral-800 ring-1 ring-neutral-200/70">
                                            {code}
                                        </code>
                                    </dt>
                                    <dd className="text-neutral-500">{meaning}</dd>
                                </div>
                            ))}
                        </dl>
                        <p className={`${ui.hint} px-5 pb-5`}>
                            {t('Linking a page that does not exist yet shows it struck through, ready to be written.')}
                        </p>
                        <div className="grid gap-2 rounded-b-2xl border-t border-neutral-100 bg-neutral-50/70 p-4">
                            <button type="submit" disabled={processing} className={ui.primaryButton}>
                                {submitLabel}
                            </button>
                            <Link href={cancelHref} className={ui.outlineButton}>
                                {t('Cancel')}
                            </Link>
                        </div>
                    </aside>
                </>
            )}
        </Form>
    );
}
