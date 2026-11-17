import { memo, useCallback } from 'react';
import { Cover } from '@/components/common/Cover';
import { ru } from '@/i18n/ru';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { playIndex, selectCurrentTrack } from '@/store/playerSlice';
import type { PlayerTrack } from '@/types/player';
import styles from './QueuePanel.module.scss';

interface ItemProps {
  track: PlayerTrack;
  queueIndex: number;
  onPlay: (queueIndex: number) => void;
}

const QueueItem = memo(function QueueItem({ track, queueIndex, onPlay }: ItemProps) {
  return (
    <button type="button" className={styles.item} onClick={() => onPlay(queueIndex)}>
      <Cover src={track.coverUrl} size={40} />
      <span className={styles.itemText}>
        <span className={styles.itemTitle}>{track.title}</span>
        <span className={styles.itemArtist}>{track.artistName}</span>
      </span>
    </button>
  );
});

/** Правая панель «Очередь»: «Сейчас играет» и треки далее из текущего контекста */
export function QueuePanel() {
  const dispatch = useAppDispatch();
  const current = useAppSelector(selectCurrentTrack);
  const queue = useAppSelector((s) => s.player.queue);
  const currentIndex = useAppSelector((s) => s.player.currentIndex);
  const contextLabel = useAppSelector((s) => s.player.contextLabel);

  const handlePlay = useCallback((index: number) => dispatch(playIndex(index)), [dispatch]);

  const upcoming = currentIndex >= 0 ? queue.slice(currentIndex + 1) : queue;

  return (
    <div className={styles.root}>
      <h2 className={styles.heading}>{ru.queue.title}</h2>
      <div className={styles.label}>{ru.queue.nowPlaying}</div>
      <div className={styles.now}>
        <Cover src={current?.coverUrl} size={50} />
        <div>
          <div className={styles.nowTitle}>{current?.title ?? ru.player.noTrack}</div>
          <div className={styles.nowArtist}>{current?.artistName ?? ru.player.noArtist}</div>
        </div>
      </div>

      <div className={styles.next}>
        {ru.queue.next}
        {contextLabel ? <span className={styles.context}> · {contextLabel}</span> : null}
      </div>

      {upcoming.length === 0 ? (
        <div className={styles.empty}>{ru.queue.empty}</div>
      ) : (
        upcoming.map((track, i) => (
          <QueueItem
            key={`${track.id}-${currentIndex + 1 + i}`}
            track={track}
            queueIndex={currentIndex + 1 + i}
            onPlay={handlePlay}
          />
        ))
      )}
    </div>
  );
}
