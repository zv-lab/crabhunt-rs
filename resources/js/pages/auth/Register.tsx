import { Form, Link } from '@inertiajs/react';
import TextField from '../../components/TextField';
import AuthLayout from '../../layouts/AuthLayout';
import { useTrans } from '../../lib/i18n';
import { ui } from '../../lib/ui';

export default function Register() {
    const t = useTrans();

    return (
        <AuthLayout title={t('Create an account')} subtitle={t('Start tracking bugs with your team.')}>
            <Form
                action="/register"
                method="post"
                resetOnError={['password', 'password_confirmation']}
                className="flex flex-col gap-5"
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
                            className={`${ui.primaryButton} mt-1 h-11 w-full text-[15px]`}
                        >
                            {t('Register')}
                        </button>
                    </>
                )}
            </Form>

            <p className="text-center text-sm text-neutral-500">
                {t('Already have an account?')}{' '}
                <Link href="/login" className="font-medium text-brand-600 transition hover:text-brand-800">
                    {t('Log in')}
                </Link>
            </p>
        </AuthLayout>
    );
}
