import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import { LikeButton } from '@/components/common/LikeButton';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { AddToPlaylistDialog } from '@/components/library/AddToPlaylistDialog';
import { DetailHeader } from '@/components/library/DetailHeader';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ru } from '@/i18n/ru';
import { fetchTrack } from '@/lib/catalogService';
import { genreLabel } from '@/lib/genres';
import { formatTime } from '@/lib/time';
import { useAppDispatch } from '@/store/hooks';
import { setQueue } from '@/store/playerSlice';
import styles from './TrackPage.module.scss';

function FeatureRow({ label, value }: { label: string; value: number }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className={styles.row}>
      <span>{label}</span>
      <LinearProgress variant="determinate" value={percent} aria-label={label} sx={{ height: 8, borderRadius: 4 }} />
      <span className={styles.value}>{percent}%</span>
    </div>
  );
}

/** Страница трека: данные, аудиохарактеристики, воспроизведение, лайк, добавление в плейлист */
export function TrackPage() {
  const { id = '' } = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const { data: track, loading, error, reload } = useAsyncData(() => fetchTrack(id), [id]);
  const [addOpen, setAddOpen] = useState(false);

  if (loading) return <Skeleton variant="rounded" height={280} sx={{ m: 1 }} aria-busy="true" />;
  if (error) return <LoadError message={error} onRetry={reload} />;
  if (track === null) {
    return (
      <>
        <PageMeta title={ru.errors.notFoundTitle} />
        <div className={styles.message}>{ru.detail.notFound}</div>
      </>
    );
  }

  return (
    <>
      <PageMeta title={track.title} description={`${track.title} — ${track.artistName}`} />
      <DetailHeader
        label={ru.detail.trackLabel}
        title={track.title}
        coverUrl={track.coverUrl}
        icon="🎵"
        meta={
          <>
            {track.artistId ? <Link to={`/artist/${track.artistId}`}>{track.artistName}</Link> : track.artistName}
            {track.albumTitle ? (
              <>
                {' • '}
                {track.albumId ? <Link to={`/album/${track.albumId}`}>{track.albumTitle}</Link> : track.albumTitle}
              </>
            ) : null}
            {' • '}
            {formatTime(track.durationSec)}
          </>
        }
        actions={
          <>
            <Button
              variant="contained"
              startIcon={<PlayArrowIcon />}
              onClick={() => dispatch(setQueue({ tracks: [track], startIndex: 0, contextLabel: track.title }))}
            >
              {ru.collection.play}
            </Button>
            <LikeButton track={track} />
            <IconButton onClick={() => setAddOpen(true)} aria-label={ru.table.addToPlaylist}>
              <PlaylistAddIcon />
            </IconButton>
          </>
        }
      />

      <section className={styles.features} aria-label={ru.detail.energy}>
        <h2 className={styles.heading}>{genreLabel(track.genre)}</h2>
        <FeatureRow label={ru.detail.energy} value={track.energy} />
        <FeatureRow label={ru.detail.danceability} value={track.danceability} />
        <FeatureRow label={ru.detail.acousticness} value={track.acousticness} />
        <p className={styles.facts}>
          {ru.detail.bpm}: {Math.round(track.bpm)} · {ru.detail.plays(track.playsCount)}
        </p>
      </section>

      <AddToPlaylistDialog track={addOpen ? track : null} onClose={() => setAddOpen(false)} />
    </>
  );
}
