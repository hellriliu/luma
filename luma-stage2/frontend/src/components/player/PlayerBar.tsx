import { memo, useState } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Slider from '@mui/material/Slider';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RepeatIcon from '@mui/icons-material/Repeat';
import RepeatOneIcon from '@mui/icons-material/RepeatOne';
import ShuffleIcon from '@mui/icons-material/Shuffle';
import SkipNextIcon from '@mui/icons-material/SkipNext';
import SkipPreviousIcon from '@mui/icons-material/SkipPrevious';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import { Cover } from '@/components/common/Cover';
import { LikeButton } from '@/components/common/LikeButton';
import { ru } from '@/i18n/ru';
import { seekTo } from '@/lib/audioController';
import { formatTime } from '@/lib/time';
import { useAppDispatch, useAppSelector, useAppStore } from '@/store/hooks';
import { selectAllTracks } from '@/store/librarySlice';
import {
  cycleRepeat,
  next,
  prev,
  selectCurrentTrack,
  setPosition,
  setQueue,
  setVolume,
  toggleShuffle,
  togglePlay,
} from '@/store/playerSlice';
import { palette } from '@/theme/palette';
import styles from './PlayerBar.module.scss';

const asNumber = (value: number | number[]): number => (Array.isArray(value) ? (value[0] ?? 0) : value);

/** Обложка, название, исполнитель и сердце слева */
function PlayerTrackInfo() {
  const track = useAppSelector(selectCurrentTrack);
  return (
    <div className={styles.info}>
      <Cover src={track?.coverUrl} size={48} />
      <div className={styles.text}>
        <span className={styles.title}>{track?.title ?? ru.player.noTrack}</span>
        <span className={styles.artist}>{track?.artistName ?? ru.player.noArtist}</span>
      </div>
      {track ? <LikeButton trackId={track.id} /> : null}
    </div>
  );
}

/** ⏮ ▶/⏸ ⏭ + перемешивание и повтор (новое по сравнению с исходником) */
function PlayerControls({ compact = false }: { compact?: boolean }) {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const isPlaying = useAppSelector((s) => s.player.isPlaying);
  const shuffle = useAppSelector((s) => s.player.shuffle);
  const repeat = useAppSelector((s) => s.player.repeat);
  const hasTrack = useAppSelector((s) => selectCurrentTrack(s) !== null);
  const allTracks = useAppSelector(selectAllTracks);

  const handlePlayPause = (): void => {
    if (!hasTrack) {
      // Как toggle_play в исходнике: если ничего не выбрано — играть с первого трека
      if (allTracks.length > 0) {
        dispatch(setQueue({ tracks: allTracks, startIndex: 0, contextLabel: ru.player.allTracks }));
      }
      return;
    }
    dispatch(togglePlay());
  };

  const handlePrev = (): void => {
    // Привычное поведение: если трек играет >3 с — перемотать в начало
    // Позиция читается из стора в момент клика — без подписки на каждый timeupdate
    if (store.getState().player.positionSec > 3) {
      seekTo(0);
      dispatch(setPosition(0));
    } else {
      dispatch(prev());
    }
  };

  const repeatLabel =
    repeat === 'one' ? ru.player.repeatOne : repeat === 'all' ? ru.player.repeatAll : ru.player.repeatOff;

  return (
    <div className={styles.controls}>
      {compact ? null : (
        <IconButton
          size="small"
          onClick={() => dispatch(toggleShuffle())}
          aria-label={shuffle ? ru.player.shuffleOff : ru.player.shuffle}
          aria-pressed={shuffle}
          sx={{ color: shuffle ? palette.accent : palette.textMuted }}
        >
          <ShuffleIcon fontSize="small" />
        </IconButton>
      )}
      <IconButton onClick={handlePrev} aria-label={ru.player.prev} disabled={!hasTrack}>
        <SkipPreviousIcon />
      </IconButton>
      <IconButton
        onClick={handlePlayPause}
        aria-label={isPlaying ? ru.player.pause : ru.player.play}
        sx={{
          width: 40,
          height: 40,
          mx: 1,
          bgcolor: palette.accent,
          color: palette.bg,
          '&:hover': { bgcolor: palette.hover, color: palette.text },
        }}
      >
        {isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
      </IconButton>
      <IconButton onClick={() => dispatch(next())} aria-label={ru.player.next} disabled={!hasTrack}>
        <SkipNextIcon />
      </IconButton>
      {compact ? null : (
        <IconButton
          size="small"
          onClick={() => dispatch(cycleRepeat())}
          aria-label={repeatLabel}
          aria-pressed={repeat !== 'off'}
          sx={{ color: repeat !== 'off' ? palette.accent : palette.textMuted }}
        >
          {repeat === 'one' ? <RepeatOneIcon fontSize="small" /> : <RepeatIcon fontSize="small" />}
        </IconButton>
      )}
    </div>
  );
}

/** Время, ползунок прогресса и общая длительность */
function ProgressSlider() {
  const dispatch = useAppDispatch();
  const hasTrack = useAppSelector((s) => selectCurrentTrack(s) !== null);
  const position = useAppSelector((s) => s.player.positionSec);
  const duration = useAppSelector((s) => s.player.durationSec);
  // is_dragging из исходника: пока тянем ползунок, не показываем позицию из audio
  const [dragValue, setDragValue] = useState<number | null>(null);

  const max = duration > 0 ? duration : 1;
  const shown = dragValue ?? position;

  return (
    <div className={styles.progress}>
      <span className={styles.time}>{formatTime(shown)}</span>
      <Slider
        size="small"
        aria-label={ru.player.progress}
        min={0}
        max={max}
        step={0.1}
        value={Math.min(shown, max)}
        disabled={!hasTrack || duration <= 0}
        onChange={(_, value) => setDragValue(asNumber(value))}
        onChangeCommitted={(_, value) => {
          const target = asNumber(value);
          seekTo(target);
          dispatch(setPosition(target));
          setDragValue(null);
        }}
      />
      <span className={styles.time}>{formatTime(duration)}</span>
    </div>
  );
}

/** 🔊 и ползунок громкости (по умолчанию 0.5) */
function VolumeControl() {
  const dispatch = useAppDispatch();
  const volume = useAppSelector((s) => s.player.volume);
  return (
    <div className={styles.right}>
      {volume === 0 ? (
        <VolumeOffIcon fontSize="small" sx={{ color: palette.textMuted }} />
      ) : (
        <VolumeUpIcon fontSize="small" sx={{ color: palette.textMuted }} />
      )}
      <Slider
        className={styles.volume}
        size="small"
        aria-label={ru.player.volume}
        min={0}
        max={1}
        step={0.01}
        value={volume}
        onChange={(_, value) => dispatch(setVolume(asNumber(value)))}
      />
    </div>
  );
}

/** Тонкая полоса прогресса для мобильного плеера */
function MobileProgress() {
  const position = useAppSelector((s) => s.player.positionSec);
  const duration = useAppSelector((s) => s.player.durationSec);
  const percent = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;
  return (
    <LinearProgress
      className={styles.mobileProgress}
      variant="determinate"
      value={percent}
      aria-hidden="true"
      sx={{ height: 3 }}
    />
  );
}

/** Нижний плеер (90px на ПК, 72px на мобильных). Не размонтируется при навигации. */
export const PlayerBar = memo(function PlayerBar() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });

  if (isMobile) {
    return (
      <div className={styles.mobile}>
        <MobileProgress />
        <PlayerTrackInfo />
        <PlayerControls compact />
      </div>
    );
  }

  return (
    <div className={styles.bar}>
      <PlayerTrackInfo />
      <div className={styles.center}>
        <PlayerControls />
        <ProgressSlider />
      </div>
      <VolumeControl />
    </div>
  );
});
