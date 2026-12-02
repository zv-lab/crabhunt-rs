import { Head, Link } from '@inertiajs/react';
import { Bug } from 'lucide-react';
import { useTrans } from '../lib/i18n';
import { ui } from '../lib/ui';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    const t = useTrans();

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-6">
            <Head title={String(error.status)} />
            <div aria-hidden className="absolute -top-32 -left-24 size-96 rounded-full bg-brand-100/60 blur-3xl" />
            <main className="relative flex flex-col items-center gap-5 text-center">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-600 text-white">
                    <Bug className="size-8" aria-hidden />
                </span>
                <p className="font-mono text-6xl font-medium tracking-tight text-neutral-950">{error.status}</p>
                <p className="max-w-sm text-neutral-600">{error.message}</p>
                <Link href="/" className={ui.primaryButton}>
                    {t('Back to the dashboard')}
                </Link>
            </main>
        </div>
    );
}
