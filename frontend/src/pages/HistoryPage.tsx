import { memo, useCallback, useMemo } from 'react';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { useListenHistory } from '@/hooks/useListenHistory';
import { ru } from '@/i18n/ru';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectTracksById } from '@/store/librarySlice';
import { selectCurrentTrack, setQueue } from '@/store/playerSlice';
import type { ListenItem } from '@/types/history';
import type { PlayerTrack } from '@/types/player';
import styles from './HistoryPage.module.scss';

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

interface RowProps {
  item: ListenItem;
  track: PlayerTrack | undefined;
  active: boolean;
  onPlay: (item: ListenItem) => void;
}

const HistoryRow = memo(function HistoryRow({ item, track, active, onPlay }: RowProps) {
  const status = item.skipped
    ? ru.history.skipped
    : item.completionPercent >= 95
      ? ru.history.completed
      : ru.history.percent(Math.round(item.completionPercent));

  return (
    <button
      type="button"
      className={`${styles.row} ${active ? styles.active : ''}`}
      disabled={track === undefined}
      onClick={() => onPlay(item)}
    >
      <span className={styles.cover} aria-hidden="true">
        🎵
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{track?.title ?? ru.history.deletedTrack}</span>
        <span className={styles.sub}>{track?.artistName ?? ''}</span>
      </span>
      <span className={styles.meta}>
        <span>{item.startedAtMs > 0 ? dateFormat.format(item.startedAtMs) : ''}</span>
        <span>
          {status}
          {item.isRepeat ? ` · ${ru.history.repeat}` : ''}
        </span>
      </span>
    </button>
  );
});

/** История прослушиваний (ТЗ 4.1.1 «з»): свежие сверху, подгрузка по 30 записей */
export function HistoryPage() {
  const dispatch = useAppDispatch();
  const uid = useAppSelector((state) => state.auth.user?.uid ?? '');
  const tracksById = useAppSelector(selectTracksById);
  const currentTrack = useAppSelector(selectCurrentTrack);
  const { items, loading, hasMore, error, loadMore } = useListenHistory(uid);

  // Очередь из истории: только записи, чей трек ещё есть в каталоге
  const playable = useMemo(
    () =>
      items.flatMap((item) => {
        const track = tracksById[item.trackId];
        return track === undefined ? [] : [{ item, track }];
      }),
    [items, tracksById],
  );

  const handlePlay = useCallback(
    (item: ListenItem) => {
      const index = playable.findIndex((entry) => entry.item.id === item.id);
      if (index < 0) return;
      dispatch(setQueue({ tracks: playable.map((e) => e.track), startIndex: index, contextLabel: ru.history.context }));
    },
    [dispatch, playable],
  );

  return (
    <>
      <PageMeta title={ru.history.title} />
      <h1 className={styles.title}>{ru.history.title}</h1>

      {items.length === 0 && loading ? (
        <div className={styles.list} aria-busy="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rounded" height={52} sx={{ mb: 1 }} />
          ))}
        </div>
      ) : items.length === 0 && error === null ? (
        <div className={styles.empty}>{ru.history.empty}</div>
      ) : (
        <div className={styles.list}>
          {items.map((item) => (
            <HistoryRow
              key={item.id}
              item={item}
              track={tracksById[item.trackId]}
              active={currentTrack?.id === item.trackId}
              onPlay={handlePlay}
            />
          ))}
          {hasMore && error === null ? (
            <div style={{ textAlign: 'center', padding: 12 }}>
              <Button onClick={loadMore} disabled={loading}>
                {ru.detail.loadMore}
              </Button>
            </div>
          ) : null}
        </div>
      )}
      {error !== null ? <LoadError message={error} onRetry={loadMore} /> : null}
    </>
  );
}
