import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { EntityCard } from '@/components/library/EntityCard';
import { TrackTable } from '@/components/library/TrackTable';
import { ru } from '@/i18n/ru';
import { searchTokens } from '@/lib/searchKeywords';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import { clearSearch, runSearch, setSearchType, type SearchType } from '@/store/searchSlice';
import styles from './SearchPage.module.scss';

/** Поиск по названию, исполнителю, альбому и жанру: debounce в TopBar, фильтр по типу, подсветка */
export function SearchPage() {
  const dispatch = useAppDispatch();
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim();
  const { status, tracks, artists, albums, type } = useAppSelector((state) => state.search);
  const currentTrack = useAppSelector(selectCurrentTrack);
  const tokens = useMemo(() => searchTokens(q), [q]);
  const tokenCount = tokens.length;

  useEffect(() => {
    if (tokenCount > 0) {
      void dispatch(runSearch(q));
    } else {
      dispatch(clearSearch());
    }
  }, [q, tokenCount, dispatch]);

  const handlePlay = useCallback(
    (index: number) => dispatch(setQueue({ tracks, startIndex: index, contextLabel: ru.searchPage.context(q) })),
    [dispatch, tracks, q],
  );

  const filters: ReadonlyArray<{ value: SearchType; label: string; count: number }> = [
    { value: 'all', label: ru.searchPage.all, count: tracks.length + artists.length + albums.length },
    { value: 'tracks', label: ru.searchPage.tracks, count: tracks.length },
    { value: 'artists', label: ru.searchPage.artists, count: artists.length },
    { value: 'albums', label: ru.searchPage.albums, count: albums.length },
  ];

  const showTracks = type === 'all' || type === 'tracks';
  const showArtists = type === 'all' || type === 'artists';
  const showAlbums = type === 'all' || type === 'albums';
  const visibleCount =
    (showTracks ? tracks.length : 0) + (showArtists ? artists.length : 0) + (showAlbums ? albums.length : 0);

  let body;
  if (q === '') {
    body = <div className={styles.message}>{ru.searchPage.hint}</div>;
  } else if (tokenCount === 0) {
    body = <div className={styles.message}>{ru.searchPage.tooShort}</div>;
  } else if (status === 'error') {
    body = <LoadError message={ru.searchPage.error} onRetry={() => void dispatch(runSearch(q))} />;
  } else if (status === 'loading' && visibleCount === 0) {
    body = (
      <div aria-busy="true" style={{ padding: 10 }}>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rounded" height={50} sx={{ mb: 1 }} />
        ))}
      </div>
    );
  } else if (status === 'ready' && visibleCount === 0) {
    body = <div className={styles.message}>{ru.searchPage.noResults(q)}</div>;
  } else {
    body = (
      <div className={status === 'loading' ? styles.stale : undefined}>
        {showArtists && artists.length > 0 ? (
          <>
            <h2 className={styles.heading}>{ru.searchPage.artists}</h2>
            <div className={styles.grid}>
              {artists.map((a) => (
                <EntityCard key={a.id} to={`/artist/${a.id}`} title={a.name} subtitle={ru.detail.artistLabel.toLowerCase()} icon="🎤" imageUrl={a.imageUrl} round />
              ))}
            </div>
          </>
        ) : null}
        {showAlbums && albums.length > 0 ? (
          <>
            <h2 className={styles.heading}>{ru.searchPage.albums}</h2>
            <div className={styles.grid}>
              {albums.map((a) => (
                <EntityCard key={a.id} to={`/album/${a.id}`} title={a.title} subtitle={a.year > 0 ? String(a.year) : ru.collection.album} icon="💿" imageUrl={a.coverUrl} />
              ))}
            </div>
          </>
        ) : null}
        {showTracks && tracks.length > 0 ? (
          <>
            <h2 className={styles.heading}>{ru.searchPage.tracks}</h2>
            <TrackTable tracks={tracks} currentTrackId={currentTrack?.id ?? null} onPlay={handlePlay} highlight={tokens} />
          </>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <PageMeta title={q === '' ? ru.nav.search : `${ru.nav.search}: ${q}`} />
      {q !== '' && tokenCount > 0 ? (
        <div className={styles.chips} role="group" aria-label={ru.nav.search}>
          {filters.map((f) => (
            <Chip
              key={f.value}
              label={status === 'ready' ? `${f.label} · ${f.count}` : f.label}
              clickable
              color={type === f.value ? 'primary' : 'default'}
              onClick={() => dispatch(setSearchType(f.value))}
              aria-pressed={type === f.value}
            />
          ))}
        </div>
      ) : null}
      {body}
    </>
  );
}
