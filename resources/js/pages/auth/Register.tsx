import { Form, Link } from '@inertiajs/react';
import TextField from '../../components/TextField';
import AuthLayout from '../../layouts/AuthLayout';
import { useTrans } from '../../lib/i18n';

export default function Register() {
    const t = useTrans();

    return (
        <AuthLayout title={t('Create an account')}>
            <Form
                action="/register"
                method="post"
                resetOnError={['password', 'password_confirmation']}
                className="flex flex-col gap-4"
            >
                {({ errors, processing }) => (
                    <>
                        <TextField
                            label={t('Name')}
                            name="name"
                            autoComplete="name"
                            required
                            autoFocus
                            error={errors.name}
                        />
                        <TextField
                            label={t('Email')}
                            name="email"
                            type="email"
                            autoComplete="username"
                            required
                            error={errors.email}
                        />
                        <TextField
                            label={t('Password')}
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            required
                            error={errors.password}
                        />
                        <TextField
                            label={t('Confirm password')}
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
                            {t('Register')}
                        </button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-stone-600">
                {t('Already have an account?')}{' '}
                <Link href="/login" className="font-medium text-orange-600 hover:underline">
                    {t('Log in')}
                </Link>
            </p>
        </AuthLayout>
    );
}
