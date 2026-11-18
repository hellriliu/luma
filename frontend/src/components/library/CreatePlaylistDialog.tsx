import { useMemo } from 'react';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { useLibraryActions } from '@/hooks/useLibraryActions';
import { ru } from '@/i18n/ru';
import { useAppSelector } from '@/store/hooks';
import { selectCollections } from '@/store/librarySlice';
import { palette } from '@/theme/palette';
import type { LibraryCollection } from '@/types/library';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Если передан — режим переименования этого плейлиста, иначе создание нового */
  rename?: LibraryCollection;
}

interface FormValues {
  name: string;
}

/** Диалог «Создать плейлист» / «Переименовать плейлист» (Formik + Yup) */
export function CreatePlaylistDialog({ open, onClose, rename }: Props) {
  const { createPlaylist, renamePlaylist } = useLibraryActions();
  const collections = useAppSelector(selectCollections);

  const schema = useMemo(() => {
    // При переименовании собственное имя не считается занятым
    const existing = new Set(
      collections.filter((c) => c.id !== rename?.id).map((c) => c.name.trim().toLowerCase()),
    );
    return Yup.object({
      name: Yup.string()
        .trim()
        .required(ru.validation.nameRequired)
        .max(100, ru.validation.nameTooLong)
        .test('unique', ru.validation.nameExists, (value) => !existing.has((value ?? '').trim().toLowerCase())),
    });
  }, [collections, rename?.id]);

  const formik = useFormik<FormValues>({
    initialValues: { name: rename?.name ?? '' },
    enableReinitialize: true,
    validationSchema: schema,
    onSubmit: (values, helpers) => {
      const name = values.name.trim();
      if (rename) {
        if (name !== rename.name) renamePlaylist(rename.id, name);
      } else {
        createPlaylist(name);
      }
      helpers.resetForm();
      onClose();
    },
  });

  const handleClose = (): void => {
    formik.resetForm();
    onClose();
  };

  const showError = formik.touched.name === true && formik.errors.name !== undefined;
  const title = rename ? ru.dialogs.renameTitle : ru.dialogs.createTitle;
  const label = rename ? ru.dialogs.renameLabel : ru.dialogs.createLabel;

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
        <DialogContent>
          <p style={{ margin: '0 0 12px', color: palette.textMuted }}>{label}</p>
          <TextField
            autoFocus
            fullWidth
            name="name"
            value={formik.values.name}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={showError}
            helperText={showError ? formik.errors.name : ' '}
            inputProps={{ 'aria-label': label, maxLength: 120 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} sx={{ color: palette.textMuted }}>
            {ru.dialogs.cancel}
          </Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
            {rename ? ru.dialogs.save : ru.dialogs.create}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
