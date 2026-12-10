import { useCallback, useEffect, useMemo, useState } from 'react';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RefreshIcon from '@mui/icons-material/Refresh';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import { FeatureBar } from '@/components/common/FeatureBar';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { DetailHeader } from '@/components/library/DetailHeader';
import { TrackTable } from '@/components/library/TrackTable';
import { useTrackCache } from '@/hooks/useTrackCache';
import { ru } from '@/i18n/ru';
import { AnalyticsTimeoutError, fetchRecommendations, type RecommendationsData } from '@/lib/analyticsApi';
import { genreLabel } from '@/lib/genres';
import { fetchStoredRecommendations } from '@/lib/recommendationsService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectTracksById } from '@/store/librarySlice';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import type { PlayerTrack } from '@/types/player';
import styles from './RecommendationsPage.module.scss';

/** BPM нормируется так же, как в аналитическом модуле (60–200) */
const bpmShare = (bpm: number): number => Math.min(1, Math.max(0, (bpm - 60) / 140));

/**
 * «Luma под вас»: плейлист формирует аналитический модуль (профиль вкуса + косинусное сходство,
 * холодный старт для новых пользователей). Сохранённый список показывается сразу,
 * пока сервер пересчитывает свежий.
 */
export function RecommendationsPage() {
  const dispatch = useAppDispatch();
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const tracksById = useAppSelector(selectTracksById);
  const currentTrack = useAppSelector(selectCurrentTrack);
  const ensureTracks = useTrackCache();

  const [trackIds, setTrackIds] = useState<string[] | null>(null);
  const [fresh, setFresh] = useState<RecommendationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (uid === null) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      // 1. Сохранённый список — мгновенно (если был)
      try {
        const stored = await fetchStoredRecommendations(uid);
        if (stored !== null) {
          await ensureTracks(stored);
          if (!cancelled) setTrackIds((previous) => previous ?? stored);
        }
      } catch {
        // сохранённого списка нет или он недоступен — ждём свежий
      }
      // 2. Свежий расчёт на сервере
      try {
        const data = await fetchRecommendations();
        await ensureTracks(data.trackIds);
        if (!cancelled) {
          setFresh(data);
          setTrackIds(data.trackIds);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof AnalyticsTimeoutError ? ru.stats.timeout : ru.recommendations.failed);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [uid, nonce, ensureTracks]);

  const tracks = useMemo<PlayerTrack[]>(
    () =>
      (trackIds ?? []).flatMap((id) => {
        const track = tracksById[id];
        return track === undefined ? [] : [track];
      }),
    [trackIds, tracksById],
  );

  const handlePlay = useCallback(
    (index: number) => dispatch(setQueue({ tracks, startIndex: index, contextLabel: ru.recommendations.title })),
    [dispatch, tracks],
  );

  const reload = (): void => setNonce((n) => n + 1);

  if (trackIds === null && loading) {
    return <Skeleton variant="rounded" height={300} sx={{ m: 1 }} aria-busy="true" />;
  }
  if (trackIds === null) {
    return <LoadError message={error ?? ru.recommendations.failed} onRetry={reload} />;
  }

  const meta =
    fresh === null ? '' : fresh.strategy === 'personalized' ? ru.recommendations.personalized : ru.recommendations.coldStart;
  const profile = fresh?.profile ?? null;
  const topGenres: Array<readonly [string, number]> = profile
    ? Object.keys(profile.genres)
        .map((genre) => [genre, profile.genres[genre] ?? 0] as const)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : [];

  return (
    <>
      <PageMeta title={ru.recommendations.title} />
      <DetailHeader
        label={ru.recommendations.label}
        title={ru.recommendations.title}
        icon="✨"
        meta={meta || `${ru.collection.owner} • ${tracks.length}`}
        actions={
          <>
            <Button variant="contained" startIcon={<PlayArrowIcon />} disabled={tracks.length === 0} onClick={() => handlePlay(0)}>
              {ru.collection.play}
            </Button>
            <IconButton onClick={reload} disabled={loading} aria-label={ru.recommendations.refresh}>
              <RefreshIcon />
            </IconButton>
          </>
        }
      />

      {error !== null ? (
        <Alert severity="warning" className={styles.notice}>
          {error}
        </Alert>
      ) : null}

      {tracks.length === 0 && !loading ? (
        <div className={styles.message}>{ru.recommendations.empty}</div>
      ) : (
        <TrackTable tracks={tracks} currentTrackId={currentTrack?.id ?? null} onPlay={handlePlay} />
      )}

      {profile !== null ? (
        <section className={styles.taste} aria-label={ru.recommendations.tasteTitle}>
          <h2 className={styles.heading}>{ru.recommendations.tasteTitle}</h2>
          <div className={styles.sub}>{ru.recommendations.genres}</div>
          <div className={styles.chips}>
            {topGenres.map(([genre, share]) => (
              <Chip key={genre} label={`${genreLabel(genre)} ${Math.round(share * 100)}%`} size="small" />
            ))}
          </div>
          <div className={styles.sub}>{ru.recommendations.features}</div>
          <FeatureBar label={ru.detail.bpm} value={bpmShare(profile.avgBpm)} />
          <FeatureBar label={ru.detail.energy} value={profile.avgEnergy} />
          <FeatureBar label={ru.detail.danceability} value={profile.avgDanceability} />
          <FeatureBar label={ru.detail.acousticness} value={profile.avgAcousticness} />
        </section>
      ) : null}
    </>
  );
}
