import { Form, Link, usePage } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import TextField from '../../components/TextField';
import AuthLayout from '../../layouts/AuthLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';

export default function Login() {
    const { sso } = usePage().props;
    const t = useTrans();

    return (
        <AuthLayout title={t('Welcome back')} subtitle={t('Log in to continue to your projects.')}>
            {sso && (
                <div className="flex flex-col gap-6">
                    {/* A full page visit: the provider's login page is on another origin. */}
                    <a href="/auth/oidc/redirect" className={`${ui.outlineButton} h-11 w-full`}>
                        <KeyRound className="size-4" aria-hidden />
                        {t('Log in with :provider', { provider: sso.name })}
                    </a>
                    <div className="flex items-center gap-4 text-xs font-medium tracking-wider text-neutral-400 uppercase">
                        <span className="h-px flex-1 bg-neutral-200" />
                        {t('or with email')}
                        <span className="h-px flex-1 bg-neutral-200" />
                    </div>
                </div>
            )}

            <Form action="/login" method="post" resetOnError={['password']} className="flex flex-col gap-5">
                {({ errors, processing }) => (
                    <>
                        <TextField
                            label={t('Email')}
                            name="email"
                            type="email"
                            autoComplete="username"
                            required
                            autoFocus
                            error={errors.email}
                        />
                        <TextField
                            label={t('Password')}
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            required
                            error={errors.password}
                        />
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-600 select-none">
                            <input
                                type="checkbox"
                                name="remember"
                                value="true"
                                className="size-4 cursor-pointer rounded accent-brand-600"
                            />
                            {t('Remember me')}
                        </label>
                        <button
                            type="submit"
                            disabled={processing}
                            className={`${ui.primaryButton} mt-1 h-11 w-full text-[15px]`}
                        >
                            {t('Log in')}
                        </button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-neutral-500">
                {t("Don't have an account?")}{' '}
                <Link href="/register" className="font-medium text-brand-600 transition hover:text-brand-800">
                    {t('Create an account')}
                </Link>
            </p>
        </AuthLayout>
    );
}
