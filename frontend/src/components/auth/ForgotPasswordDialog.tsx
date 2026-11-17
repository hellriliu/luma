import { useState } from 'react';
import { useFormik } from 'formik';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { requestPasswordReset } from '@/lib/authService';
import { errorMessage } from '@/lib/errors';
import { textFieldProps } from '@/lib/formHelpers';
import { resetSchema } from '@/lib/validation';

interface Props {
  open: boolean;
  initialEmail: string;
  onClose: () => void;
}

/** Восстановление пароля (ТЗ 4.1.1 «г»). Ответ одинаков для любого email — без утечки списка аккаунтов. */
export function ForgotPasswordDialog({ open, initialEmail, onClose }: Props) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: { email: initialEmail },
    enableReinitialize: true,
    validationSchema: resetSchema,
    onSubmit: async (values) => {
      setError(null);
      try {
        await requestPasswordReset(values.email.trim());
        setDone(true);
      } catch (e) {
        const message = errorMessage(e);
        // «Пользователь не найден» не раскрываем: считаем успехом
        if (message === ru.authErrors.invalidCredentials) setDone(true);
        else setError(message);
      }
    },
  });

  const handleClose = (): void => {
    setDone(false);
    setError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 700 }}>{ru.auth.resetTitle}</DialogTitle>
        <DialogContent>
          {done ? (
            <Alert severity="success">{ru.auth.resetDone}</Alert>
          ) : (
            <>
              <p style={{ margin: '0 0 12px' }}>{ru.auth.resetText}</p>
              <TextField
                {...textFieldProps(formik, 'email')}
                autoFocus
                type="email"
                label={ru.auth.email}
                autoComplete="email"
              />
              {error ? <Alert severity="error">{error}</Alert> : null}
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose}>{ru.auth.close}</Button>
          {done ? null : (
            <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
              {ru.auth.resetSend}
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  );
}
