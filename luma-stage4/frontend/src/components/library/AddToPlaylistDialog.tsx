import { useSnackbar } from 'notistack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import { useLibraryActions } from '@/hooks/useLibraryActions';
import { ru } from '@/i18n/ru';
import { useAppSelector } from '@/store/hooks';
import { selectCollections } from '@/store/librarySlice';
import { palette } from '@/theme/palette';
import type { PlayerTrack } from '@/types/player';

interface Props {
  /** Трек, который добавляем; null — диалог закрыт */
  track: PlayerTrack | null;
  onClose: () => void;
}

/** Модальное окно «Куда добавить?» (add_track_to_playlist_dialog в исходнике) */
export function AddToPlaylistDialog({ track, onClose }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const { addTrack } = useLibraryActions();
  const collections = useAppSelector(selectCollections);

  // «Luma под вас» формируется автоматически и вручную не редактируется
  const targets = collections.filter((c) => c.kind === 'playlist' && c.special !== 'recommended');

  const handlePick = (collectionId: string): void => {
    const target = targets.find((c) => c.id === collectionId);
    if (track === null || target === undefined) return;
    if (target.trackIds.includes(track.id)) {
      enqueueSnackbar(ru.toasts.trackAlready(target.name), { variant: 'info' });
    } else {
      addTrack(collectionId, track);
      enqueueSnackbar(ru.toasts.trackAdded(target.name), { variant: 'success' });
    }
    onClose();
  };

  return (
    <Dialog open={track !== null} onClose={onClose} fullWidth maxWidth="xs">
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
