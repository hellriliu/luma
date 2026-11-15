import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { PageMeta } from '@/components/common/PageMeta';
import { TrackTable } from '@/components/library/TrackTable';
import { ru, tracksCount } from '@/i18n/ru';
import { formatTime } from '@/lib/time';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectCollections, selectLibraryStatus, selectTracksById } from '@/store/librarySlice';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import type { PlayerTrack } from '@/types/player';
import styles from './CollectionPage.module.scss';

interface Props {
  /** true для маршрута /favorites — берём системный плейлист «Любимые треки» */
  favorites?: boolean;
}

/** Страница альбома/плейлиста: шапка и таблица треков (show_playlist_view в исходнике) */
export function CollectionPage({ favorites = false }: Props) {
  const { id } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const collections = useAppSelector(selectCollections);
  const tracksById = useAppSelector(selectTracksById);
  const status = useAppSelector(selectLibraryStatus);
  const currentTrack = useAppSelector(selectCurrentTrack);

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

  const totalSeconds = useMemo(() => tracks.reduce((sum, t) => sum + t.durationSec, 0), [tracks]);

  // Очередь строится из открытого списка, а не из всех треков (исправление исходника)
  const handlePlay = useCallback(
    (index: number) => {
      if (collection === undefined) return;
      dispatch(setQueue({ tracks, startIndex: index, contextLabel: collection.name }));
    },
    [collection, dispatch, tracks],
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
  const icon = isAlbum ? '💿' : collection.special === 'favorites' ? '❤️' : '🎵';

  return (
    <>
      <PageMeta title={collection.name} />
      <section className={styles.header}>
        <div className={styles.cover} aria-hidden="true">
          {icon}
        </div>
        <div className={styles.info}>
          <div className={styles.label}>{isAlbum ? ru.collection.albumLabel : ru.collection.playlistLabel}</div>
          <h1 className={styles.name}>{collection.name}</h1>
          <div className={styles.meta}>
            {ru.collection.owner} • {tracksCount(tracks.length)}, {formatTime(totalSeconds)}
          </div>
          <div className={styles.actions}>
            <Button
              variant="contained"
              startIcon={<PlayArrowIcon />}
              disabled={tracks.length === 0}
              onClick={() => handlePlay(0)}
            >
              {ru.collection.play}
            </Button>
          </div>
        </div>
      </section>
      <TrackTable tracks={tracks} currentTrackId={currentTrack?.id ?? null} onPlay={handlePlay} />
    </>
  );
}
