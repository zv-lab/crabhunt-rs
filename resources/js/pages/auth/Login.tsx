import { Form, Link, usePage } from '@inertiajs/react';
import TextField from '../../components/TextField';
import AuthLayout from '../../layouts/AuthLayout';
import { useTrans } from '../../lib/i18n';

export default function Login() {
    const { sso } = usePage().props;
    const t = useTrans();

    return (
        <AuthLayout title={t('auth.login.title')}>
            {sso && (
                <>
                    {/* A full page visit: the provider's login page is on another origin. */}
                    <a
                        href="/auth/oidc/redirect"
                        className="rounded-lg bg-stone-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-stone-700"
                    >
                        {t('auth.login.sso', { provider: sso.name })}
                    </a>
                    <div className="flex items-center gap-3 text-xs text-stone-400">
                        <span className="h-px flex-1 bg-stone-200" />
                        {t('auth.login.or_email')}
                        <span className="h-px flex-1 bg-stone-200" />
                    </div>
                </>
            )}

            <Form action="/login" method="post" resetOnError={['password']} className="flex flex-col gap-4">
                {({ errors, processing }) => (
                    <>
                        <TextField
                            label={t('fields.email')}
                            name="email"
                            type="email"
                            autoComplete="username"
                            required
                            autoFocus
                            error={errors.email}
                        />
                        <TextField
                            label={t('fields.password')}
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            required
                            error={errors.password}
                        />
                        <label className="flex items-center gap-2 text-sm text-stone-600">
                            <input type="checkbox" name="remember" value="true" className="accent-orange-600" />
                            {t('auth.login.remember')}
                        </label>
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-500 disabled:opacity-60"
                        >
                            {t('auth.login.submit')}
                        </button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-stone-600">
                {t('auth.login.no_account')}{' '}
                <Link href="/register" className="font-medium text-orange-600 hover:underline">
                    {t('auth.register.submit')}
                </Link>
            </p>
        </AuthLayout>
    );
}
