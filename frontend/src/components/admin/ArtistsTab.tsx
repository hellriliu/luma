import { useState } from 'react';
import { useSnackbar } from 'notistack';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ru } from '@/i18n/ru';
import { AdminError, deleteArtist } from '@/lib/adminService';
import { errorMessage } from '@/lib/errors';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';
import { AdminTable, Thumb, type Column } from './AdminTable';
import styles from './Admin.module.scss';
import { ArtistDialog } from './ArtistDialog';

interface Props {
  artists: readonly ArtistItem[];
  tracks: readonly CatalogTrack[];
  albums: readonly AlbumItem[];
  limit: number;
  onChanged: () => void;
}

/** Вкладка «Исполнители» */
export function ArtistsTab({ artists, tracks, albums, limit, onChanged }: Props) {
  const { enqueueSnackbar } = useSnackbar();
  const [dialog, setDialog] = useState<{ artist: ArtistItem | null } | null>(null);
  const [toDelete, setToDelete] = useState<ArtistItem | null>(null);

  const columns: ReadonlyArray<Column<ArtistItem>> = [
    {
      header: ru.admin.artists.name,
      render: (a) => (
        <span className={styles.cellMain}>
          <Thumb url={a.imageUrl} icon="🎤" round />
          <span>{a.name}</span>
        </span>
      ),
    },
    { header: ru.admin.tabs.albums, align: 'right', render: (a) => albums.filter((x) => x.artistId === a.id).length },
    { header: ru.admin.tabs.tracks, align: 'right', render: (a) => tracks.filter((x) => x.artistId === a.id).length },
  ];

  const handleDelete = async (): Promise<void> => {
    if (toDelete === null) return;
    const target = toDelete;
    setToDelete(null);
    try {
      await deleteArtist(target);
      enqueueSnackbar(ru.admin.common.deleted, { variant: 'success' });
      onChanged();
    } catch (e) {
      const message = e instanceof AdminError ? ru.admin.errors.artistHasContent : `${ru.admin.common.deleteFailed} ${errorMessage(e)}`;
      enqueueSnackbar(message, { variant: 'warning' });
    }
  };

  return (
    <>
      <AdminTable
        rows={artists}
        columns={columns}
        getKey={(a) => a.id}
        searchText={(a) => a.name}
        limit={limit}
        toolbar={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialog({ artist: null })}>
            {ru.admin.artists.add}
          </Button>
        }
        renderActions={(a) => (
          <>
            <IconButton size="small" aria-label={ru.admin.common.edit} onClick={() => setDialog({ artist: a })}>
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" aria-label={ru.admin.common.delete} onClick={() => setToDelete(a)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </>
        )}
      />
      <ArtistDialog open={dialog !== null} artist={dialog?.artist ?? null} onClose={() => setDialog(null)} onSaved={onChanged} />
      <ConfirmDialog
        open={toDelete !== null}
        title={ru.admin.artists.deleteTitle}
        text={ru.admin.artists.deleteText(toDelete?.name ?? '')}
        confirmLabel={ru.admin.common.delete}
        onClose={() => setToDelete(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  );
}
