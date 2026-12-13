import { useMemo, useState } from 'react';
import { useFormik } from 'formik';
import { useSnackbar } from 'notistack';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import MenuItem from '@mui/material/MenuItem';
import Slider from '@mui/material/Slider';
import TextField from '@mui/material/TextField';
import { ru } from '@/i18n/ru';
import { findByName, validateFile } from '@/lib/adminHelpers';
import { saveTrack } from '@/lib/adminService';
import { trackSchema } from '@/lib/adminValidation';
import { readAudioTags } from '@/lib/audioTags';
import { errorMessage } from '@/lib/errors';
import { textFieldProps } from '@/lib/formHelpers';
import { GENRES } from '@/lib/genres';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';
import styles from './Admin.module.scss';
import { FilePicker } from './FilePicker';

interface Props {
  open: boolean;
  /** null — создание нового трека */
  track: CatalogTrack | null;
  artists: readonly ArtistItem[];
  albums: readonly AlbumItem[];
  onClose: () => void;
  onSaved: () => void;
}

interface FormValues {
  title: string;
  artistName: string;
  albumTitle: string;
  genre: string;
  durationSec: string;
  bpm: string;
  energy: number;
  danceability: number;
  acousticness: number;
  audioUrl: string;
  coverUrl: string;
}

const emptyValues: FormValues = {
  title: '',
  artistName: '',
  albumTitle: '',
  genre: '',
  durationSec: '',
  bpm: '120',
  energy: 0.5,
  danceability: 0.5,
  acousticness: 0.5,
  audioUrl: '',
  coverUrl: '',
};

const fromTrack = (t: CatalogTrack): FormValues => ({
  title: t.title,
  artistName: t.artistName,
  albumTitle: t.albumTitle,
  genre: t.genre,
  durationSec: String(Math.round(t.durationSec)),
  bpm: String(Math.round(t.bpm)),
  energy: t.energy,
  danceability: t.danceability,
  acousticness: t.acousticness,
  audioUrl: t.audioUrl,
  coverUrl: t.coverUrl,
});

type FeatureKey = 'energy' | 'danceability' | 'acousticness';
const FEATURES: ReadonlyArray<{ key: FeatureKey; label: string }> = [
  { key: 'energy', label: ru.admin.tracks.energy },
  { key: 'danceability', label: ru.admin.tracks.danceability },
  { key: 'acousticness', label: ru.admin.tracks.acousticness },
];

/**
 * Добавление и редактирование трека. При выборе MP3 название, исполнитель, альбом,
 * длительность (и BPM, если он есть в тегах) подставляются из ID3-тегов; жанр и
 * характеристики (BPM, energy, danceability, acousticness) вводит администратор.
 */
export function TrackDialog({ open, track, artists, albums, onClose, onSaved }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [tagsNote, setTagsNote] = useState<{ severity: 'success' | 'info'; text: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const formik = useFormik<FormValues>({
    initialValues: track ? fromTrack(track) : emptyValues,
    enableReinitialize: true,
    validationSchema: trackSchema,
    onSubmit: async (values) => {
      setError(null);
      if (audioFile === null && values.audioUrl.trim() === '') {
        setError(ru.admin.tracks.noAudio);
        return;
      }
      try {
        await saveTrack({
          id: track?.id ?? null,
          previous: track ?? undefined,
          input: {
            title: values.title,
            artistName: values.artistName,
            albumTitle: values.albumTitle,
            genre: values.genre,
            durationSec: Number(values.durationSec),
            bpm: Number(values.bpm),
            energy: values.energy,
            danceability: values.danceability,
            acousticness: values.acousticness,
            audioUrl: values.audioUrl,
            coverUrl: values.coverUrl,
          },
          artists,
          albums,
          audioFile,
          coverFile,
          onProgress: setProgress,
        });
        enqueueSnackbar(ru.admin.common.saved, { variant: 'success' });
        handleClose();
        onSaved();
      } catch (e) {
        setError(`${ru.admin.common.saveFailed} ${errorMessage(e)}`);
      } finally {
        setProgress(null);
      }
    },
  });

  const handleClose = (): void => {
    formik.resetForm();
    setAudioFile(null);
    setCoverFile(null);
    setFileError(null);
    setTagsNote(null);
    setError(null);
    onClose();
  };

  const handleAudio = async (file: File): Promise<void> => {
    const problem = validateFile(file, 'audio');
    if (problem !== null) {
      setFileError(problem === 'type' ? ru.admin.errors.audioType : ru.admin.errors.audioSize);
      return;
    }
    setFileError(null);
    setAudioFile(file);

    const tags = await readAudioTags(file);
    setTagsNote({
      severity: tags.fromTags ? 'success' : 'info',
      text: tags.fromTags ? ru.admin.tracks.tagsRead : ru.admin.tracks.tagsMissing,
    });
    const current = formik.values;
    // Новый трек — подставляем всё; при замене файла у существующего — только длительность и BPM
    await formik.setValues(
      {
        ...current,
        ...(track === null ? { title: tags.title, artistName: tags.artist, albumTitle: tags.album } : {}),
        durationSec: tags.durationSec !== null ? String(tags.durationSec) : current.durationSec,
        bpm: tags.bpm !== null ? String(tags.bpm) : current.bpm,
      },
      false,
    );
  };

  const handleCover = (file: File): void => {
    const problem = validateFile(file, 'image');
    if (problem !== null) {
      setFileError(problem === 'type' ? ru.admin.errors.imageType : ru.admin.errors.imageSize);
      return;
    }
    setFileError(null);
    setCoverFile(file);
  };

  const artistNames = useMemo(() => artists.map((a) => a.name), [artists]);
  // Альбомы выбранного исполнителя (если он уже есть в базе)
  const albumTitles = useMemo(() => {
    const artist = findByName(artists, formik.values.artistName, (a) => a.name);
    return albums.filter((a) => artist === undefined || a.artistId === artist.id).map((a) => a.title);
  }, [artists, albums, formik.values.artistName]);

  const genreError = formik.touched.genre === true && typeof formik.errors.genre === 'string';
  const busy = formik.isSubmitting;

  return (
    <Dialog open={open} onClose={busy ? undefined : handleClose} fullWidth maxWidth="md" scroll="paper">
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogTitle sx={{ fontWeight: 700 }}>{track ? ru.admin.tracks.edit : ru.admin.tracks.add}</DialogTitle>
        <DialogContent dividers>
          {error ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          ) : null}

          <div className={styles.section}>{ru.admin.tracks.audioSection}</div>
          <FilePicker label={ru.admin.tracks.audioFile} accept=".mp3,audio/mpeg" file={audioFile} disabled={busy} onSelect={(f) => void handleAudio(f)} />
          <p className={styles.note}>{ru.admin.tracks.audioHint}</p>
          {tagsNote ? (
            <Alert severity={tagsNote.severity} sx={{ mb: 1 }}>
              {tagsNote.text}
            </Alert>
          ) : null}
          {fileError ? (
            <Alert severity="warning" sx={{ mb: 1 }}>
              {fileError}
            </Alert>
          ) : null}
          <TextField {...textFieldProps(formik, 'audioUrl')} label={ru.admin.tracks.audioUrl} />
          <p className={styles.note}>{ru.admin.tracks.storageHint}</p>

          <div className={styles.formGrid}>
            <div className={styles.full}>
              <TextField {...textFieldProps(formik, 'title')} label={ru.admin.tracks.title} />
            </div>
            <div>
              <Autocomplete
                freeSolo
                options={artistNames}
                inputValue={formik.values.artistName}
                onInputChange={(_, value) => void formik.setFieldValue('artistName', value)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    name="artistName"
                    label={ru.admin.tracks.artist}
                    onBlur={formik.handleBlur}
                    error={formik.touched.artistName === true && typeof formik.errors.artistName === 'string'}
                    helperText={
                      formik.touched.artistName === true && typeof formik.errors.artistName === 'string'
                        ? formik.errors.artistName
                        : ru.admin.tracks.artistHint
                    }
                  />
                )}
              />
            </div>
            <div>
              <Autocomplete
                freeSolo
                options={albumTitles}
                inputValue={formik.values.albumTitle}
                onInputChange={(_, value) => void formik.setFieldValue('albumTitle', value)}
                renderInput={(params) => (
                  <TextField {...params} name="albumTitle" label={ru.admin.tracks.album} helperText={ru.admin.tracks.albumHint} />
                )}
              />
            </div>
            <div>
              <TextField
                select
                fullWidth
                name="genre"
                label={ru.admin.tracks.genre}
                value={formik.values.genre}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={genreError}
                helperText={genreError ? formik.errors.genre : ' '}
              >
                {GENRES.map((g) => (
                  <MenuItem key={g.value} value={g.value}>
                    {g.label}
                  </MenuItem>
                ))}
              </TextField>
            </div>
            <div>
              <TextField {...textFieldProps(formik, 'durationSec')} label={ru.admin.tracks.duration} />
            </div>
            <div>
              <TextField {...textFieldProps(formik, 'bpm')} label={ru.admin.tracks.bpm} />
            </div>
            <div />
          </div>

          {FEATURES.map((feature) => (
            <div key={feature.key} className={styles.sliderRow}>
              <span>{feature.label}</span>
              <Slider
                min={0}
                max={1}
                step={0.01}
                value={formik.values[feature.key]}
                onChange={(_, value) => void formik.setFieldValue(feature.key, Array.isArray(value) ? (value[0] ?? 0) : value)}
                aria-label={feature.label}
              />
              <span className={styles.sliderValue}>{formik.values[feature.key].toFixed(2)}</span>
            </div>
          ))}

          <div className={styles.section} style={{ marginTop: 12 }}>
            {ru.admin.tracks.coverSection}
          </div>
          <FilePicker label={ru.admin.tracks.coverFile} accept="image/*" file={coverFile} disabled={busy} onSelect={handleCover} />
          <p className={styles.note}>{ru.admin.tracks.coverHint}</p>
          <TextField {...textFieldProps(formik, 'coverUrl')} label={ru.admin.tracks.coverUrl} />

          {progress !== null ? (
            <div>
              <p className={styles.note}>{ru.admin.tracks.uploading}</p>
              <LinearProgress variant="determinate" value={Math.round(progress * 100)} />
            </div>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleClose} disabled={busy}>
            {ru.admin.common.cancel}
          </Button>
          <Button type="submit" variant="contained" disabled={busy}>
            {ru.admin.common.save}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
