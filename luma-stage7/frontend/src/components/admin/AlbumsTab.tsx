import { useState } from 'react';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ru } from '@/i18n/ru';
import { AdminError, deleteAlbum } from '@/lib/adminService';
import { errorMessage } from '@/lib/errors';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';
import { AdminTable, Thumb, type Column } from './AdminTable';
import styles from './Admin.module.scss';
import { AlbumDialog } from './AlbumDialog';

interface Props {
  albums: readonly AlbumItem[];
  artists: readonly ArtistItem[];
  tracks: readonly CatalogTrack[];
  limit: number;
  onChanged: () => void;
}

/** Вкладка «Альбомы» */
export function AlbumsTab({ albums, artists, tracks, limit, onChanged }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const [dialog, setDialog] = useState<{ album: AlbumItem | null } | null>(null);
  const [toDelete, setToDelete] = useState<AlbumItem | null>(null);

  const artistName = (id: string): string => artists.find((a) => a.id === id)?.name ?? '—';

  const columns: ReadonlyArray<Column<AlbumItem>> = [
    {
      header: ru.admin.albums.title,
      render: (a) => (
        <span className={styles.cellMain}>
          <Thumb url={a.coverUrl} icon="💿" />
          <span>{a.title}</span>
        </span>
      ),
    },
    { header: ru.admin.albums.artist, render: (a) => artistName(a.artistId) },
    { header: ru.admin.albums.year, align: 'right', render: (a) => (a.year > 0 ? a.year : '—') },
    { header: ru.admin.albums.tracks, align: 'right', render: (a) => tracks.filter((t) => t.albumId === a.id).length },
  ];

  const handleDelete = async (): Promise<void> => {
    if (toDelete === null) return;
    const target = toDelete;
    setToDelete(null);
    try {
      await deleteAlbum(target);
      enqueueSnackbar(ru.admin.common.deleted, { variant: 'success' });
      onChanged();
    } catch (e) {
      const message = e instanceof AdminError ? ru.admin.errors.albumHasTracks : `${ru.admin.common.deleteFailed} ${errorMessage(e)}`;
      enqueueSnackbar(message, { variant: 'warning' });
    }
  };

  return (
    <>
      <AdminTable
        rows={albums}
        columns={columns}
        getKey={(a) => a.id}
        searchText={(a) => `${a.title} ${artistName(a.artistId)}`}
        limit={limit}
        toolbar={
          <Button variant="contained" startIcon={<AddIcon />} disabled={artists.length === 0} onClick={() => setDialog({ album: null })}>
            {ru.admin.albums.add}
          </Button>
        }
        renderActions={(a) => (
          <>
            <IconButton size="small" aria-label={ru.admin.common.edit} onClick={() => setDialog({ album: a })}>
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" aria-label={ru.admin.common.delete} onClick={() => setToDelete(a)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </>
        )}
      />
      <AlbumDialog open={dialog !== null} album={dialog?.album ?? null} artists={artists} onClose={() => setDialog(null)} onSaved={onChanged} />
      <ConfirmDialog
        open={toDelete !== null}
        title={ru.admin.albums.deleteTitle}
        text={ru.admin.albums.deleteText(toDelete?.title ?? '')}
        confirmLabel={ru.admin.common.delete}
        onClose={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
