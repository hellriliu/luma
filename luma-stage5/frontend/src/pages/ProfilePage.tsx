import { useState } from 'react';
import { useFormik } from 'formik';
import { useSnackbar } from 'notistack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { PageMeta } from '@/components/common/PageMeta';
import { ru } from '@/i18n/ru';
import { deleteAccount } from '@/lib/api';
import { logoutUser, updateUserSettings } from '@/lib/authService';
import { errorMessage } from '@/lib/errors';
import { clearEventsFor } from '@/lib/eventQueue';
import { textFieldProps } from '@/lib/formHelpers';
import { GENRES } from '@/lib/genres';
import { clearPlayed } from '@/lib/playedTracks';
import { profileSchema } from '@/lib/validation';
import { useAppSelector } from '@/store/hooks';
import { palette } from '@/theme/palette';
import styles from './ProfilePage.module.scss';

/** Профиль: имя, любимый жанр, выход и удаление аккаунта (152-ФЗ) */
export function ProfilePage() {
  const user = useAppSelector((state) => state.auth.user);
  const { enqueueSnackbar } = useSnackbar();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const formik = useFormik({
    initialValues: { displayName: user?.displayName ?? '', favoriteGenre: user?.favoriteGenre ?? '' },
    enableReinitialize: true,
    validationSchema: profileSchema,
    onSubmit: async (values) => {
      if (user === null) return;
      try {
        await updateUserSettings(user.uid, {
          displayName: values.displayName.trim(),
          favoriteGenre: values.favoriteGenre === '' ? null : values.favoriteGenre,
        });
        enqueueSnackbar(ru.profile.saved, { variant: 'success' });
      } catch (e) {
        enqueueSnackbar(`${ru.profile.saveFailed}. ${errorMessage(e)}`, { variant: 'error' });
      }
    },
  });

  const handleLogout = async (): Promise<void> => {
    await logoutUser();
    window.location.assign('/login');
  };

  const handleDelete = async (): Promise<void> => {
    setDeleting(true);
    try {
      await deleteAccount();
      // Локальные данные пользователя (очередь событий, история повторов) тоже удаляем
      if (user !== null) {
        await clearEventsFor(user.uid);
        clearPlayed(user.uid);
      }
      await logoutUser().catch(() => undefined);
      window.location.assign('/login');
    } catch {
      enqueueSnackbar(ru.profile.deleteFailed, { variant: 'error' });
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (user === null) return null;

  return (
    <>
      <PageMeta title={ru.profile.title} />
      <section className={styles.card}>
        <h1 className={styles.title}>{ru.profile.title}</h1>
        <p className={styles.email}>
          {ru.profile.email}: {user.email}
        </p>
        <form onSubmit={formik.handleSubmit} noValidate>
          <TextField {...textFieldProps(formik, 'displayName')} label={ru.profile.name} autoComplete="name" />
          <TextField
            select
            fullWidth
            name="favoriteGenre"
            label={ru.profile.favoriteGenre}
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
          <div className={styles.actions}>
            <Button type="submit" variant="contained" disabled={formik.isSubmitting || !formik.dirty}>
              {ru.profile.save}
            </Button>
            <Button onClick={() => void handleLogout()} sx={{ color: palette.text }}>
              {ru.profile.logout}
            </Button>
            <Button color="error" onClick={() => setDeleteOpen(true)}>
              {ru.profile.deleteAccount}
            </Button>
          </div>
        </form>
        <p className={styles.note}>
          <strong>{ru.profile.dataTitle}.</strong> {ru.profile.dataText}
        </p>
      </section>

      <Dialog open={deleteOpen} onClose={() => (deleting ? undefined : setDeleteOpen(false))} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 700 }}>{ru.profile.deleteTitle}</DialogTitle>
        <DialogContent>{ru.profile.deleteText}</DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteOpen(false)} disabled={deleting}>
            {ru.dialogs.cancel}
          </Button>
          <Button color="error" variant="contained" onClick={() => void handleDelete()} disabled={deleting}>
            {ru.profile.deleteConfirm}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
