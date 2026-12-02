import { Form, Link, usePage } from '@inertiajs/react';
import TextField from '../../components/TextField';
import AuthLayout from '../../layouts/AuthLayout';
import { useTrans } from '../../lib/i18n';

export default function Login() {
    const { sso } = usePage().props;
    const t = useTrans();

    return (
        <AuthLayout title={t('Log in')}>
            {sso && (
                <>
                    {/* A full page visit: the provider's login page is on another origin. */}
                    <a
                        href="/auth/oidc/redirect"
                        className="rounded-lg bg-stone-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-stone-700"
                    >
                        {t('Log in with :provider', { provider: sso.name })}
                    </a>
                    <div className="flex items-center gap-3 text-xs text-stone-400">
                        <span className="h-px flex-1 bg-stone-200" />
                        {t('or with email')}
                        <span className="h-px flex-1 bg-stone-200" />
                    </div>
                </>
            )}

            <Form action="/login" method="post" resetOnError={['password']} className="flex flex-col gap-4">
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
                        <label className="flex items-center gap-2 text-sm text-stone-600">
                            <input type="checkbox" name="remember" value="true" className="accent-orange-600" />
                            {t('Remember me')}
                        </label>
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-500 disabled:opacity-60"
                        >
                            {t('Log in')}
                        </button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-stone-600">
                {t("Don't have an account?")}{' '}
                <Link href="/register" className="font-medium text-orange-600 hover:underline">
                    {t('Register')}
                </Link>
            </p>
        </AuthLayout>
    );
}
