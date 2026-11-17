import { useMemo } from 'react';
import { useFormik } from 'formik';
import { useSnackbar } from 'notistack';
import * as Yup from 'yup';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addCollection, selectCollections } from '@/store/librarySlice';
import { palette } from '@/theme/palette';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface FormValues {
  name: string;
}

/** Диалог «Создать плейлист» (CTkInputDialog в исходнике) с валидацией Formik + Yup */
export function CreatePlaylistDialog({ open, onClose }: Props) {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const collections = useAppSelector(selectCollections);

  const schema = useMemo(() => {
    const existing = new Set(collections.map((c) => c.name.trim().toLowerCase()));
    return Yup.object({
      name: Yup.string()
        .trim()
        .required(ru.validation.nameRequired)
        .max(100, ru.validation.nameTooLong)
        .test('unique', ru.validation.nameExists, (value) => !existing.has((value ?? '').trim().toLowerCase())),
    });
  }, [collections]);

  const formik = useFormik<FormValues>({
    initialValues: { name: '' },
    validationSchema: schema,
    onSubmit: (values, helpers) => {
      const name = values.name.trim();
      dispatch(addCollection(name));
      enqueueSnackbar(ru.toasts.playlistCreated(name), { variant: 'success' });
      helpers.resetForm();
      onClose();
    },
  });

  const handleClose = (): void => {
    formik.resetForm();
    onClose();
  };

  const showError = formik.touched.name === true && formik.errors.name !== undefined;

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 700 }}>{ru.dialogs.createTitle}</DialogTitle>
        <DialogContent>
          <p style={{ margin: '0 0 12px', color: palette.textMuted }}>{ru.dialogs.createLabel}</p>
          <TextField
            autoFocus
            fullWidth
            name="name"
            value={formik.values.name}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            error={showError}
            helperText={showError ? formik.errors.name : ' '}
            inputProps={{ 'aria-label': ru.dialogs.createLabel, maxLength: 120 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} sx={{ color: palette.textMuted }}>
            {ru.dialogs.cancel}
          </Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
            {ru.dialogs.create}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
