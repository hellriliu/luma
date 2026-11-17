import { useCallback, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { DetailHeader } from '@/components/library/DetailHeader';
import { TrackTable } from '@/components/library/TrackTable';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ru, tracksCount } from '@/i18n/ru';
import { fetchAlbum, fetchArtist, fetchTracksByAlbum } from '@/lib/catalogService';
import { formatTime } from '@/lib/time';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import styles from './ArtistPage.module.scss';

/** Страница альбома: шапка, исполнитель, год и список треков */
export function AlbumPage() {
  const { id = '' } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const currentTrack = useAppSelector(selectCurrentTrack);

  const { data, loading, error, reload } = useAsyncData(async () => {
    const album = await fetchAlbum(id);
    if (album === null) return null;
    const [tracks, artist] = await Promise.all([fetchTracksByAlbum(id), fetchArtist(album.artistId)]);
    return { album, tracks, artist };
  }, [id]);

  const tracks = data?.tracks;
  const albumTitle = data?.album.title ?? '';
  const totalSeconds = useMemo(() => (tracks ?? []).reduce((sum, t) => sum + t.durationSec, 0), [tracks]);
  const handlePlay = useCallback(
    (index: number) => {
      if (tracks) dispatch(setQueue({ tracks, startIndex: index, contextLabel: albumTitle }));
    },
    [dispatch, tracks, albumTitle],
  );

  if (loading) return <Skeleton variant="rounded" height={280} sx={{ m: 1 }} aria-busy="true" />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (data === null) {
    return (
      <>
        <PageMeta title={ru.errors.notFoundTitle} />
        <div className={styles.message}>{ru.detail.notFound}</div>
      </>
    );
  }

  const { album, artist } = data;
  return (
    <>
      <PageMeta title={album.title} description={artist ? `${album.title} — ${artist.name}` : undefined} />
      <DetailHeader
        label={ru.collection.albumLabel}
        title={album.title}
        coverUrl={album.coverUrl}
        icon="💿"
        meta={
          <>
            {artist ? <Link to={`/artist/${artist.id}`}>{artist.name}</Link> : ru.collection.owner}
            {' • '}
            {album.year > 0 ? album.year : ru.detail.unknownYear}
            {' • '}
            {tracksCount(data.tracks.length)}, {formatTime(totalSeconds)}
          </>
        }
        actions={
          <Button variant="contained" startIcon={<PlayArrowIcon />} disabled={data.tracks.length === 0} onClick={() => handlePlay(0)}>
            {ru.collection.play}
          </Button>
        }
      />
      <TrackTable tracks={data.tracks} currentTrackId={currentTrack?.id ?? null} onPlay={handlePlay} />
    </>
  );
}
