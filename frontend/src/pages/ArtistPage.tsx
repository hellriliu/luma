import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { DetailHeader } from '@/components/library/DetailHeader';
import { EntityCard } from '@/components/library/EntityCard';
import { TrackTable } from '@/components/library/TrackTable';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ru, tracksCount } from '@/i18n/ru';
import { fetchAlbumsByArtist, fetchArtist, fetchTracksByArtist } from '@/lib/catalogService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import styles from './ArtistPage.module.scss';

/** Страница исполнителя: описание, треки и альбомы */
export function ArtistPage() {
  const { id = '' } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const currentTrack = useAppSelector(selectCurrentTrack);

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [artist, tracks, albums] = await Promise.all([
      fetchArtist(id),
      fetchTracksByArtist(id),
      fetchAlbumsByArtist(id),
    ]);
    return { artist, tracks, albums };
  }, [id]);

  const artistName = data?.artist?.name ?? '';
  const tracks = data?.tracks;
  const handlePlay = useCallback(
    (index: number) => {
      if (tracks) dispatch(setQueue({ tracks, startIndex: index, contextLabel: artistName }));
    },
    [dispatch, tracks, artistName],
  );

  if (loading) return <Skeleton variant="rounded" height={280} sx={{ m: 1 }} aria-busy="true" />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (data === null || data.artist === null) {
    return (
      <>
        <PageMeta title={ru.errors.notFoundTitle} />
        <div className={styles.message}>{ru.detail.notFound}</div>
      </>
    );
  }

  const { artist, albums } = data;
  return (
    <>
      <PageMeta title={artist.name} description={artist.bio || undefined} />
      <DetailHeader
        label={ru.detail.artistLabel}
        title={artist.name}
        coverUrl={artist.imageUrl}
        icon="🎤"
        roundCover
        meta={`${tracksCount(data.tracks.length)} • ${ru.searchPage.albums.toLowerCase()}: ${albums.length}`}
        actions={
          <Button variant="contained" startIcon={<PlayArrowIcon />} disabled={data.tracks.length === 0} onClick={() => handlePlay(0)}>
            {ru.collection.play}
          </Button>
        }
      />
      <p className={styles.bio}>{artist.bio || ru.detail.noBio}</p>

      {albums.length > 0 ? (
        <>
          <h2 className={styles.heading}>{ru.detail.albumsHeading}</h2>
          <div className={styles.grid}>
            {albums.map((a) => (
              <EntityCard key={a.id} to={`/album/${a.id}`} title={a.title} subtitle={a.year > 0 ? String(a.year) : ru.collection.album} icon="💿" imageUrl={a.coverUrl} />
            ))}
          </div>
        </>
      ) : null}

      <h2 className={styles.heading}>{ru.detail.tracksHeading}</h2>
      <TrackTable tracks={data.tracks} currentTrackId={currentTrack?.id ?? null} onPlay={handlePlay} />
    </>
  );
}
