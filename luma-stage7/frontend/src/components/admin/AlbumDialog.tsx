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
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { validateFile } from '@/lib/adminHelpers';
import { newDocId, saveAlbum, uploadCover } from '@/lib/adminService';
import { albumSchema } from '@/lib/adminValidation';
import { errorMessage } from '@/lib/errors';
import { textFieldProps } from '@/lib/formHelpers';
import { deleteStorageFile } from '@/lib/storageService';
import type { AlbumItem, ArtistItem } from '@/types/catalog';
import styles from './Admin.module.scss';
import { FilePicker } from './FilePicker';

interface Props {
  open: boolean;
  /** null — создание нового альбома */
  album: AlbumItem | null;
  artists: readonly ArtistItem[];
  onClose: () => void;
  onSaved: () => void;
}

/** Создание и редактирование альбома (название, исполнитель, год, обложка) */
export function AlbumDialog({ open, album, artists, onClose, onSaved }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const formik = useFormik({
    initialValues: {
      title: album?.title ?? '',
      artistId: album?.artistId ?? '',
      year: album ? String(album.year) : String(new Date().getFullYear()),
      coverUrl: album?.coverUrl ?? '',
    },
    enableReinitialize: true,
    validationSchema: albumSchema,
    onSubmit: async (values) => {
      setError(null);
      const artist = artists.find((a) => a.id === values.artistId);
      if (artist === undefined) return;
      const id = album?.id ?? newDocId('albums');
      let uploaded: string | null = null;
      try {
        let coverUrl = values.coverUrl.trim();
        if (file) {
          uploaded = await uploadCover('albums', id, file, setProgress);
          coverUrl = uploaded;
        }
        await saveAlbum(
          id,
          { title: values.title, artistId: artist.id, artistName: artist.name, year: Number(values.year), coverUrl },
          album?.title,
        );
        if (album && file && album.coverUrl !== coverUrl) await deleteStorageFile(album.coverUrl);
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

  const artistError = formik.touched.artistId === true && typeof formik.errors.artistId === 'string';

  return (
    <Dialog open={open} onClose={formik.isSubmitting ? undefined : handleClose} fullWidth maxWidth="sm">
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 700 }}>{album ? ru.admin.albums.edit : ru.admin.albums.add}</DialogTitle>
        <DialogContent>
          {error ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          ) : null}
          <TextField {...textFieldProps(formik, 'title')} label={ru.admin.albums.title} autoFocus sx={{ mt: 1 }} />
          {album ? <p className={styles.note}>{ru.admin.albums.renameNote}</p> : null}
          <TextField
            select
            fullWidth
            name="artistId"
            label={ru.admin.albums.artist}
            value={formik.values.artistId}
            onChange={formik.handleChange}
            onBlur={formik.handleBlur}
            disabled={album !== null}
            error={artistError}
            helperText={album ? ru.admin.albums.artistLocked : artistError ? formik.errors.artistId : ' '}
          >
            {artists.map((a) => (
              <MenuItem key={a.id} value={a.id}>
                {a.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField {...textFieldProps(formik, 'year')} label={ru.admin.albums.year} />

          <div className={styles.section}>{ru.admin.albums.cover}</div>
          <FilePicker label={ru.admin.albums.coverFile} accept="image/*" file={file} disabled={formik.isSubmitting} onSelect={handleFile} />
          {fileError ? <Alert severity="warning" sx={{ mb: 1 }}>{fileError}</Alert> : null}
          <TextField {...textFieldProps(formik, 'coverUrl')} label={ru.admin.albums.coverUrl} />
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
