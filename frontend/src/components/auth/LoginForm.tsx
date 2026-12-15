'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useFormik } from 'formik';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { loginUser } from '@/lib/authService';
import { errorMessage } from '@/lib/errors';
import { isFirebaseConfigured } from '@/lib/firebase';
import { textFieldProps } from '@/lib/formHelpers';
import { loginSchema } from '@/lib/validation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setAuthError } from '@/store/authSlice';
import { AuthCard } from './AuthCard';
import styles from './AuthCard.module.scss';
import { ForgotPasswordDialog } from './ForgotPasswordDialog';
import { PasswordField } from './PasswordField';
import { useAuthRedirect } from './useAuthRedirect';

/** Форма входа (Formik + Yup) */
export function LoginForm() {
  useAuthRedirect();
  const dispatch = useAppDispatch();
  const sessionError = useAppSelector((state) => state.auth.error);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const formik = useFormik({
    initialValues: { email: '', password: '' },
    validationSchema: loginSchema,
    onSubmit: async (values) => {
      setError(null);
      dispatch(setAuthError(null));
      try {
        await loginUser(values.email.trim(), values.password);
        // Переход выполнит useAuthRedirect, когда загрузится профиль
      } catch (e) {
        setError(errorMessage(e));
      }
    },
  });

  // Firebase не настроен — константа сборки, одинаковая на сервере и клиенте.
  // Рендерим детерминированно: AuthListener выставляет ту же ошибку в эффекте,
  // но он срабатывает раньше гидратации Suspense-границы страницы, из-за чего
  // серверный HTML (без алерта) не совпадал с клиентским (с алертом).
  const notConfigured = !isFirebaseConfigured();
  const shownError = notConfigured ? ru.authErrors.notConfigured : (error ?? sessionError);

  return (
    <AuthCard title={ru.auth.loginTitle}>
      <form onSubmit={formik.handleSubmit} noValidate>
        {shownError ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {shownError}
          </Alert>
        ) : null}
        <TextField
          {...textFieldProps(formik, 'email')}
          type="email"
          label={ru.auth.email}
          autoComplete="email"
          autoFocus
        />
        <PasswordField {...textFieldProps(formik, 'password')} label={ru.auth.password} autoComplete="current-password" />
        <Button type="submit" fullWidth variant="contained" size="large" disabled={formik.isSubmitting} sx={{ mb: 1 }}>
          {ru.auth.submitLogin}
        </Button>
        <div className={styles.footer}>
          <Button size="small" onClick={() => setResetOpen(true)}>
            {ru.auth.forgot}
          </Button>
        </div>
        <div className={styles.footer}>
          <Link href="/register" className={styles.link}>
            {ru.auth.toRegister}
          </Link>
        </div>
      </form>
      <ForgotPasswordDialog open={resetOpen} initialEmail={formik.values.email} onClose={() => setResetOpen(false)} />
    </AuthCard>
  );
}
