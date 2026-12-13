import { useState } from 'react';
import { useFormik } from 'formik';
import { useSnackbar } from 'notistack';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { validateFile } from '@/lib/adminHelpers';
import { newDocId, saveArtist, uploadCover } from '@/lib/adminService';
import { artistSchema } from '@/lib/adminValidation';
import { errorMessage } from '@/lib/errors';
import { textFieldProps } from '@/lib/formHelpers';
import { deleteStorageFile } from '@/lib/storageService';
import type { ArtistItem } from '@/types/catalog';
import styles from './Admin.module.scss';
import { FilePicker } from './FilePicker';

interface Props {
  open: boolean;
  /** null — создание нового исполнителя */
  artist: ArtistItem | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Создание и редактирование исполнителя (имя, описание, фото) */
export function ArtistDialog({ open, artist, onClose, onSaved }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: { name: artist?.name ?? '', bio: artist?.bio ?? '', imageUrl: artist?.imageUrl ?? '' },
    enableReinitialize: true,
    validationSchema: artistSchema,
    onSubmit: async (values) => {
      setError(null);
      const id = artist?.id ?? newDocId('artists');
      let uploaded: string | null = null;
      try {
        let imageUrl = values.imageUrl.trim();
        if (file) {
          uploaded = await uploadCover('artists', id, file, setProgress);
          imageUrl = uploaded;
        }
        await saveArtist(id, { name: values.name, bio: values.bio, imageUrl }, artist?.name);
        if (artist && file && artist.imageUrl !== imageUrl) await deleteStorageFile(artist.imageUrl);
        enqueueSnackbar(ru.admin.common.saved, { variant: 'success' });
        handleClose();
        onSaved();
      } catch (e) {
        if (uploaded !== null) await deleteStorageFile(uploaded);
        setError(`${ru.admin.common.saveFailed} ${errorMessage(e)}`);
      } finally {
        setProgress(null);
      }
    },
  });

  const handleClose = (): void => {
    formik.resetForm();
    setFile(null);
    setFileError(null);
    setError(null);
    onClose();
  };

  const handleFile = (selected: File): void => {
    const problem = validateFile(selected, 'image');
    if (problem !== null) {
      setFileError(problem === 'type' ? ru.admin.errors.imageType : ru.admin.errors.imageSize);
      return;
    }
    setFileError(null);
    setFile(selected);
  };

  return (
    <Dialog open={open} onClose={formik.isSubmitting ? undefined : handleClose} fullWidth maxWidth="sm">
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 700 }}>{artist ? ru.admin.artists.edit : ru.admin.artists.add}</DialogTitle>
        <DialogContent>
          {error ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          ) : null}
          <TextField {...textFieldProps(formik, 'name')} label={ru.admin.artists.name} autoFocus sx={{ mt: 1 }} />
          {artist ? <p className={styles.note}>{ru.admin.artists.renameNote}</p> : null}
          <TextField {...textFieldProps(formik, 'bio')} label={ru.admin.artists.bio} multiline minRows={3} />

          <div className={styles.section}>{ru.admin.artists.image}</div>
          <FilePicker label={ru.admin.artists.imageFile} accept="image/*" file={file} disabled={formik.isSubmitting} onSelect={handleFile} />
          {fileError ? <Alert severity="warning" sx={{ mb: 1 }}>{fileError}</Alert> : null}
          <TextField {...textFieldProps(formik, 'imageUrl')} label={ru.admin.artists.imageUrl} />
          {progress !== null ? <LinearProgress variant="determinate" value={Math.round(progress * 100)} sx={{ mt: 1 }} /> : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} disabled={formik.isSubmitting}>
            {ru.admin.common.cancel}
          </Button>
          <Button type="submit" variant="contained" disabled={formik.isSubmitting}>
            {ru.admin.common.save}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
