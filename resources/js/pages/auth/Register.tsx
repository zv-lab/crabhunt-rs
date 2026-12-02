import { Form, Link } from '@inertiajs/react';
import TextField from '../../components/TextField';
import AuthLayout from '../../layouts/AuthLayout';
import { useTrans } from '../../lib/i18n';

export default function Register() {
    const t = useTrans();

    return (
        <AuthLayout title={t('auth.register.title')}>
            <Form
                action="/register"
                method="post"
                resetOnError={['password', 'password_confirmation']}
                className="flex flex-col gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <TextField
                            label={t('fields.name')}
                            name="name"
                            autoComplete="name"
                            required
                            autoFocus
                            error={errors.name}
                        />
                        <TextField
                            label={t('fields.email')}
                            name="email"
                            type="email"
                            autoComplete="username"
                            required
                            error={errors.email}
                        />
                        <TextField
                            label={t('fields.password')}
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            required
                            error={errors.password}
                        />
                        <TextField
                            label={t('fields.password_confirmation')}
                            name="password_confirmation"
                            type="password"
                            autoComplete="new-password"
                            required
                            error={errors.password_confirmation}
                        />
                        <button
                            type="submit"
                            disabled={processing}
                            className="cursor-pointer rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-500 disabled:opacity-60"
                        >
                            {t('auth.register.submit')}
                        </button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-stone-600">
                {t('auth.register.has_account')}{' '}
                <Link href="/login" className="font-medium text-orange-600 hover:underline">
                    {t('auth.login.submit')}
                </Link>
            </p>
        </AuthLayout>
    );
}
