import { useCallback, useEffect, useMemo, useRef } from 'react';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { MediaCard } from '@/components/library/MediaCard';
import { TrackTable } from '@/components/library/TrackTable';
import { useCatalogPages } from '@/hooks/useCatalogPages';
import { ru } from '@/i18n/ru';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectCollections, selectLibraryStatus } from '@/store/librarySlice';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import type { LibraryCollection } from '@/types/library';
import styles from './HomePage.module.scss';

const isCollection = (value: LibraryCollection | undefined): value is LibraryCollection => value !== undefined;

/**
 * Главная: «С чего начать» и «Твои плейлисты».
 * Карточки строятся из данных медиатеки, а не из захардкоженных названий исходника.
 */
export function HomePage() {
  const dispatch = useAppDispatch();
  const collections = useAppSelector(selectCollections);
  const status = useAppSelector(selectLibraryStatus);
  const currentTrack = useAppSelector(selectCurrentTrack);
  const catalog = useCatalogPages();
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const { hasMore, loading: catalogLoading, error: catalogError, loadMore } = catalog;

  // Ленивая подгрузка: следующая страница каталога грузится при приближении к концу списка
  useEffect(() => {
    const node = sentinelRef.current;
    if (node === null || !hasMore || catalogLoading || catalogError !== null) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) loadMore();
      },
      { rootMargin: '300px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, catalogLoading, catalogError, loadMore, catalog.tracks.length]);

  const handlePlayCatalog = useCallback(
    (index: number) =>
      dispatch(setQueue({ tracks: catalog.tracks, startIndex: index, contextLabel: ru.detail.catalog })),
    [dispatch, catalog.tracks],
  );

  const { start, mine } = useMemo(() => {
    const favorites = collections.find((c) => c.special === 'favorites');
    const recommended = collections.find((c) => c.special === 'recommended');
    const albums = collections.filter((c) => c.kind === 'album');
    return {
      start: [favorites, recommended, ...albums].filter(isCollection).slice(0, 4),
      mine: collections.filter((c) => c.kind === 'playlist' && c.special === null),
    };
  }, [collections]);

  const loading = status === 'idle' || status === 'loading';

  return (
    <>
      <PageMeta title={ru.nav.home} />
      <h1 className={styles.heading}>{ru.home.start}</h1>
      {loading && collections.length === 0 ? (
        <div className={styles.grid} aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={260} />
          ))}
        </div>
      ) : start.length === 0 ? (
        <div className={styles.empty}>{ru.home.empty}</div>
      ) : (
        <div className={styles.grid}>
          {start.map((c) => (
            <MediaCard key={c.id} collection={c} />
          ))}
        </div>
      )}

      {mine.length > 0 ? (
        <>
          <h2 className={styles.heading}>{ru.home.myPlaylists}</h2>
          <div className={styles.grid}>
            {mine.map((c) => (
              <MediaCard key={c.id} collection={c} />
            ))}
          </div>
        </>
      ) : null}

      <h2 className={styles.heading}>{ru.detail.catalog}</h2>
      {catalog.tracks.length === 0 && catalogLoading ? (
        <div aria-busy="true" style={{ padding: '0 10px' }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rounded" height={50} sx={{ mb: 1 }} />
          ))}
        </div>
      ) : catalog.tracks.length === 0 && catalogError === null ? (
        <div className={styles.empty}>{ru.detail.catalogEmpty}</div>
      ) : (
        <TrackTable tracks={catalog.tracks} currentTrackId={currentTrack?.id ?? null} onPlay={handlePlayCatalog} />
      )}
      {catalogError !== null ? <LoadError message={catalogError} onRetry={catalog.retry} /> : null}
      {hasMore && catalog.tracks.length > 0 && catalogError === null ? (
        <div ref={sentinelRef} style={{ textAlign: 'center', padding: 16 }}>
          <Button onClick={loadMore} disabled={catalogLoading}>
            {ru.detail.loadMore}
          </Button>
        </div>
      ) : null}
    </>
  );
}
