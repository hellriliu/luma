import { useSnackbar } from 'notistack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { ru } from '@/i18n/ru';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { addTrackToCollection, selectCollections } from '@/store/librarySlice';
import { palette } from '@/theme/palette';

interface Props {
  /** id трека, который добавляем; null — диалог закрыт */
  trackId: string | null;
  onClose: () => void;
}

/** Модальное окно «Куда добавить?» (add_track_to_playlist_dialog в исходнике) */
export function AddToPlaylistDialog({ trackId, onClose }: Props) {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const collections = useAppSelector(selectCollections);

  // Альбомы и «Luma под вас» (формируется автоматически) вручную не редактируются
  const targets = collections.filter((c) => c.kind === 'playlist' && c.special !== 'recommended');

  const handlePick = (collectionId: string): void => {
    const target = targets.find((c) => c.id === collectionId);
    if (trackId === null || target === undefined) return;
    if (target.trackIds.includes(trackId)) {
      enqueueSnackbar(ru.toasts.trackAlready(target.name), { variant: 'info' });
    } else {
      dispatch(addTrackToCollection({ collectionId, trackId }));
      enqueueSnackbar(ru.toasts.trackAdded(target.name), { variant: 'success' });
    }
    onClose();
  };

  return (
    <Dialog open={trackId !== null} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ textAlign: 'center', fontWeight: 700 }}>{ru.dialogs.addToTitle}</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1, pb: 3 }}>
        {targets.length === 0 ? (
          <p style={{ textAlign: 'center', color: palette.textMuted }}>{ru.dialogs.noPlaylists}</p>
        ) : (
          targets.map((c) => (
            <Button
              key={c.id}
              fullWidth
              onClick={() => handlePick(c.id)}
              sx={{ bgcolor: palette.card, color: palette.text, '&:hover': { bgcolor: palette.hover } }}
            >
              {c.name}
            </Button>
          ))
        )}
      </DialogContent>
    </Dialog>
  );
}
