import { useMemo } from 'react';
import Skeleton from '@mui/material/Skeleton';
import { PageMeta } from '@/components/common/PageMeta';
import { MediaCard } from '@/components/library/MediaCard';
import { ru } from '@/i18n/ru';
import { useAppSelector } from '@/store/hooks';
import { selectCollections, selectLibraryStatus } from '@/store/librarySlice';
import type { LibraryCollection } from '@/types/library';
import styles from './HomePage.module.scss';

const isCollection = (value: LibraryCollection | undefined): value is LibraryCollection => value !== undefined;

/**
 * Главная: «С чего начать» и «Твои плейлисты».
 * Карточки строятся из данных медиатеки, а не из захардкоженных названий исходника.
 */
export function HomePage() {
  const collections = useAppSelector(selectCollections);
  const status = useAppSelector(selectLibraryStatus);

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
    </>
  );
}
