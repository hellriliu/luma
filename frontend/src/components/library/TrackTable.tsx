import { memo, useCallback, useState, type KeyboardEvent, type MouseEvent } from 'react';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import IconButton from '@mui/material/IconButton';
import { Highlight } from '@/components/common/Highlight';
import { LikeButton } from '@/components/common/LikeButton';
import { ru } from '@/i18n/ru';
import { formatTime } from '@/lib/time';
import { palette } from '@/theme/palette';
import type { PlayerTrack } from '@/types/player';
import { AddToPlaylistDialog } from './AddToPlaylistDialog';
import styles from './TrackTable.module.scss';

interface RowProps {
  track: PlayerTrack;
  index: number;
  active: boolean;
  highlight: readonly string[];
  onPlay: (index: number) => void;
  onMore: (track: PlayerTrack) => void;
}

/** Строка таблицы: #, название + исполнитель, ❤ и •••, длительность */
const TrackRow = memo(function TrackRow({ track, index, active, highlight, onPlay, onMore }: RowProps) {
  const handleKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPlay(index);
    }
  };
  const handleMore = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation();
    onMore(track);
  };

  return (
    <div
      role="row"
      tabIndex={0}
      className={`${styles.row} ${active ? styles.active : ''}`}
      onClick={() => onPlay(index)}
      onKeyDown={handleKey}
    >
      <span role="cell" className={styles.num}>
        {index + 1}
      </span>
      <span role="cell" className={styles.titleCell}>
        <span className={styles.title}>
          <Highlight text={track.title} tokens={highlight} />
        </span>
        <span className={styles.artist}>
          <Highlight text={track.artistName} tokens={highlight} />
        </span>
      </span>
      <span role="cell" className={styles.actions}>
        <LikeButton track={track} size="small" />
        <IconButton
          size="small"
          onClick={handleMore}
          aria-label={ru.table.addToPlaylist}
          sx={{ color: palette.text, '&:hover': { backgroundColor: palette.hover } }}
        >
          <MoreHorizIcon fontSize="small" />
        </IconButton>
      </span>
      <span role="cell" className={styles.duration}>
        {formatTime(track.durationSec)}
      </span>
    </div>
  );
});

interface Props {
  tracks: PlayerTrack[];
  currentTrackId: string | null;
  onPlay: (index: number) => void;
  /** Слова поискового запроса для подсветки (нижний регистр) */
  highlight?: readonly string[];
}

/** Таблица треков плейлиста/альбома. Одно диалоговое окно «Куда добавить?» на всю таблицу. */
const NO_HIGHLIGHT: readonly string[] = [];

export function TrackTable({ tracks, currentTrackId, onPlay, highlight = NO_HIGHLIGHT }: Props) {
  const [addTrack, setAddTrack] = useState<PlayerTrack | null>(null);
  const handleMore = useCallback((track: PlayerTrack) => setAddTrack(track), []);

  if (tracks.length === 0) {
    return <div className={styles.empty}>{ru.collection.empty}</div>;
  }

  return (
    <div className={styles.table} role="table">
      <div className={styles.head} role="row">
        <span role="columnheader" style={{ textAlign: 'center' }}>
          {ru.table.number}
        </span>
        <span role="columnheader">{ru.table.title}</span>
        <span />
        <span role="columnheader" className={styles.headIcon} aria-label={ru.table.duration}>
          <AccessTimeIcon fontSize="small" />
        </span>
      </div>
      {tracks.map((track, index) => (
        <TrackRow
          key={`${track.id}-${index}`}
          track={track}
          index={index}
          active={track.id === currentTrackId}
          highlight={highlight}
          onPlay={onPlay}
          onMore={handleMore}
        />
      ))}
      <AddToPlaylistDialog track={addTrack} onClose={() => setAddTrack(null)} />
    </div>
  );
}
