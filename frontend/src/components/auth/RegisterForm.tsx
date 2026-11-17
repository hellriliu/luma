'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useFormik } from 'formik';
import { useSnackbar } from 'notistack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { registerUser } from '@/lib/authService';
import { errorMessage } from '@/lib/errors';
import { textFieldProps } from '@/lib/formHelpers';
import { GENRES } from '@/lib/genres';
import { registerSchema } from '@/lib/validation';
import { AuthCard } from './AuthCard';
import styles from './AuthCard.module.scss';
import { PasswordField } from './PasswordField';
import { useAuthRedirect } from './useAuthRedirect';

interface RegisterValues {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  favoriteGenre: string;
  consent: boolean;
}

/** Форма регистрации: Formik + Yup, любимый жанр (онбординг) и согласие на обработку ПДн */
export function RegisterForm() {
  useAuthRedirect();
  const { enqueueSnackbar } = useSnackbar();
  const [error, setError] = useState<string | null>(null);

  const formik = useFormik<RegisterValues>({
    initialValues: { displayName: '', email: '', password: '', confirmPassword: '', favoriteGenre: '', consent: false },
    validationSchema: registerSchema,
    onSubmit: async (values) => {
      setError(null);
      try {
        const displayName = values.displayName.trim();
        await registerUser({
          displayName,
          email: values.email.trim(),
          password: values.password,
          favoriteGenre: values.favoriteGenre === '' ? null : values.favoriteGenre,
        });
        enqueueSnackbar(ru.auth.welcome(displayName), { variant: 'success' });
        // Переход выполнит useAuthRedirect, когда загрузится профиль
      } catch (e) {
        setError(errorMessage(e));
      }
    },
  });

  const consentError = formik.touched.consent === true && typeof formik.errors.consent === 'string';

  return (
    <AuthCard title={ru.auth.registerTitle}>
      <form onSubmit={formik.handleSubmit} noValidate>
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}
        <TextField {...textFieldProps(formik, 'displayName')} label={ru.auth.displayName} autoComplete="name" autoFocus />
        <TextField {...textFieldProps(formik, 'email')} type="email" label={ru.auth.email} autoComplete="email" />
        <PasswordField {...textFieldProps(formik, 'password')} label={ru.auth.password} autoComplete="new-password" />
        <PasswordField
          {...textFieldProps(formik, 'confirmPassword')}
          label={ru.auth.confirmPassword}
          autoComplete="new-password"
        />
        <TextField
          select
          fullWidth
          name="favoriteGenre"
          label={ru.auth.favoriteGenre}
          value={formik.values.favoriteGenre}
          onChange={formik.handleChange}
          sx={{ mb: 2 }}
        >
          <MenuItem value="">{ru.auth.noGenre}</MenuItem>
          {GENRES.map((g) => (
            <MenuItem key={g.value} value={g.value}>
              {g.label}
            </MenuItem>
          ))}
        </TextField>

        <p className={styles.hint}>{ru.auth.consentHint}</p>
        <FormControlLabel
          control={
            <Checkbox name="consent" checked={formik.values.consent} onChange={formik.handleChange} onBlur={formik.handleBlur} />
          }
          label={ru.auth.consent}
        />
        <FormHelperText error={consentError} sx={{ mt: -0.5, mb: 1.5, minHeight: 20 }}>
          {consentError ? formik.errors.consent : ' '}
        </FormHelperText>

        <Button type="submit" fullWidth variant="contained" size="large" disabled={formik.isSubmitting} sx={{ mb: 1 }}>
          {ru.auth.submitRegister}
        </Button>
        <div className={styles.footer}>
          <Link href="/login" className={styles.link}>
            {ru.auth.toLogin}
          </Link>
        </div>
      </form>
    </AuthCard>
  );
}
