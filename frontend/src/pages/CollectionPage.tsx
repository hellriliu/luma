import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditIcon from '@mui/icons-material/Edit';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageMeta } from '@/components/common/PageMeta';
import { CreatePlaylistDialog } from '@/components/library/CreatePlaylistDialog';
import { DetailHeader } from '@/components/library/DetailHeader';
import { TrackTable } from '@/components/library/TrackTable';
import { useLibraryActions } from '@/hooks/useLibraryActions';
import { ru, tracksCount } from '@/i18n/ru';
import { formatTime } from '@/lib/time';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  selectCollections,
  selectLibraryStatus,
  selectMissingTrackIds,
  selectTracksById,
} from '@/store/librarySlice';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import type { PlayerTrack } from '@/types/player';
import styles from './CollectionPage.module.scss';

interface Props {
  /** true для маршрута /favorites — берём системный плейлист «Любимые треки» */
  favorites?: boolean;
}

/** Страница плейлиста/избранного: шапка, таблица треков, переименование и удаление */
export function CollectionPage({ favorites = false }: Props) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { removeTrack, deletePlaylist } = useLibraryActions();
  const collections = useAppSelector(selectCollections);
  const tracksById = useAppSelector(selectTracksById);
  const missing = useAppSelector(selectMissingTrackIds);
  const status = useAppSelector(selectLibraryStatus);
  const currentTrack = useAppSelector(selectCurrentTrack);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const collection = useMemo(
    () => (favorites ? collections.find((c) => c.special === 'favorites') : collections.find((c) => c.id === id)),
    [collections, favorites, id],
  );

  const tracks = useMemo<PlayerTrack[]>(
    () =>
      collection === undefined
        ? []
        : collection.trackIds.flatMap((trackId) => {
            const track = tracksById[trackId];
            return track === undefined ? [] : [track];
          }),
    [collection, tracksById],
  );

  // Треки, данные которых ещё грузятся (удалённые из каталога не считаются)
  const pending = useMemo(
    () =>
      collection === undefined
        ? 0
        : collection.trackIds.filter((trackId) => tracksById[trackId] === undefined && !missing.includes(trackId)).length,
    [collection, tracksById, missing],
  );

  const totalSeconds = useMemo(() => tracks.reduce((sum, t) => sum + t.durationSec, 0), [tracks]);

  // Очередь строится из открытого списка, а не из всех треков (исправление исходника)
  const handlePlay = useCallback(
    (index: number) => {
      if (collection === undefined) return;
      dispatch(setQueue({ tracks, startIndex: index, contextLabel: collection.name }));
    },
    [collection, dispatch, tracks],
  );

  const handleRemove = useCallback(
    (track: PlayerTrack) => {
      if (collection !== undefined) removeTrack(collection.id, track.id);
    },
    [collection, removeTrack],
  );

  if (collection === undefined) {
    if (status === 'idle' || status === 'loading') {
      return <Skeleton variant="rounded" height={280} sx={{ m: 1 }} aria-busy="true" />;
    }
    return (
      <>
        <PageMeta title={ru.errors.notFoundTitle} />
        <div className={styles.message}>{ru.collection.notFound}</div>
      </>
    );
  }

  const isAlbum = collection.kind === 'album';
  const isFavorites = collection.special === 'favorites';
  const editable = collection.special === null && collection.kind === 'playlist';
  const icon = isAlbum ? '💿' : isFavorites ? '❤️' : '🎵';

  return (
    <>
      <PageMeta title={collection.name} />
      <DetailHeader
        label={isAlbum ? ru.collection.albumLabel : ru.collection.playlistLabel}
        title={collection.name}
        icon={icon}
        meta={`${ru.collection.owner} • ${tracksCount(tracks.length)}, ${formatTime(totalSeconds)}`}
        actions={
          <>
            <Button variant="contained" startIcon={<PlayArrowIcon />} disabled={tracks.length === 0} onClick={() => handlePlay(0)}>
              {ru.collection.play}
            </Button>
            {editable ? (
              <>
                <IconButton onClick={() => setRenameOpen(true)} aria-label={ru.collection.rename}>
                  <EditIcon />
                </IconButton>
                <IconButton onClick={() => setDeleteOpen(true)} aria-label={ru.collection.delete}>
                  <DeleteOutlineIcon />
                </IconButton>
              </>
            ) : null}
          </>
        }
      />

      <TrackTable
        tracks={tracks}
        currentTrackId={currentTrack?.id ?? null}
        onPlay={handlePlay}
        onRemove={handleRemove}
        removeLabel={isFavorites ? ru.likes.remove : ru.collection.removeFromPlaylist}
      />
      {pending > 0 ? (
        <div aria-busy="true" aria-label={ru.collection.loadingTracks} style={{ padding: '0 20px' }}>
          {Array.from({ length: Math.min(pending, 3) }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={50} sx={{ mb: 1 }} />
          ))}
        </div>
      ) : null}

      {editable ? (
        <>
          <CreatePlaylistDialog open={renameOpen} onClose={() => setRenameOpen(false)} rename={collection} />
          <ConfirmDialog
            open={deleteOpen}
            title={ru.collection.deleteTitle}
            text={ru.collection.deleteText(collection.name)}
            confirmLabel={ru.collection.deleteConfirm}
            onClose={() => setDeleteOpen(false)}
            onConfirm={() => {
              setDeleteOpen(false);
              deletePlaylist(collection.id, collection.name);
              navigate('/');
            }}
          />
        </>
      ) : null}
    </>
  );
}
