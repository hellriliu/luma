import { useState } from 'react';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ru } from '@/i18n/ru';
import { deleteTrack } from '@/lib/adminService';
import { errorMessage } from '@/lib/errors';
import { genreLabel } from '@/lib/genres';
import { formatTime } from '@/lib/time';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';
import { AdminTable, Thumb, type Column } from './AdminTable';
import styles from './Admin.module.scss';
import { TrackDialog } from './TrackDialog';

interface Props {
  tracks: readonly CatalogTrack[];
  artists: readonly ArtistItem[];
  albums: readonly AlbumItem[];
  limit: number;
  onChanged: () => void;
}

const columns: ReadonlyArray<Column<CatalogTrack>> = [
  {
    header: ru.admin.tracks.title,
    render: (t) => (
      <span className={styles.cellMain}>
        <Thumb url={t.coverUrl} icon="🎵" />
        <span>{t.title}</span>
      </span>
    ),
  },
  { header: ru.admin.tracks.artist, render: (t) => t.artistName },
  { header: ru.admin.tracks.album, render: (t) => t.albumTitle || '—' },
  { header: ru.admin.tracks.genre, render: (t) => genreLabel(t.genre) },
  { header: ru.admin.tracks.bpm, align: 'right', render: (t) => Math.round(t.bpm) },
  { header: ru.admin.tracks.durationShort, align: 'right', render: (t) => formatTime(t.durationSec) },
  { header: ru.admin.tracks.plays, align: 'right', render: (t) => t.playsCount },
];

/** Вкладка «Треки»: список, добавление, редактирование, удаление */
export function TracksTab({ tracks, artists, albums, limit, onChanged }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const [dialog, setDialog] = useState<{ track: CatalogTrack | null } | null>(null);
  const [toDelete, setToDelete] = useState<CatalogTrack | null>(null);

  const handleDelete = async (): Promise<void> => {
    if (toDelete === null) return;
    const target = toDelete;
    setToDelete(null);
    try {
      await deleteTrack(target);
      enqueueSnackbar(ru.admin.common.deleted, { variant: 'success' });
      onChanged();
    } catch (e) {
      enqueueSnackbar(`${ru.admin.common.deleteFailed} ${errorMessage(e)}`, { variant: 'error' });
    }
  };

  return (
    <>
      <AdminTable
        rows={tracks}
        columns={columns}
        getKey={(t) => t.id}
        searchText={(t) => `${t.title} ${t.artistName} ${t.albumTitle} ${genreLabel(t.genre)}`}
        limit={limit}
        toolbar={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialog({ track: null })}>
            {ru.admin.tracks.add}
          </Button>
        }
        renderActions={(t) => (
          <>
            <IconButton size="small" aria-label={ru.admin.common.edit} onClick={() => setDialog({ track: t })}>
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" aria-label={ru.admin.common.delete} onClick={() => setToDelete(t)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </>
        )}
      />
      <TrackDialog
        open={dialog !== null}
        track={dialog?.track ?? null}
        artists={artists}
        albums={albums}
        onClose={() => setDialog(null)}
        onSaved={onChanged}
      />
      <ConfirmDialog
        open={toDelete !== null}
        title={ru.admin.tracks.deleteTitle}
        text={ru.admin.tracks.deleteText(toDelete?.title ?? '')}
        confirmLabel={ru.admin.common.delete}
        onClose={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
