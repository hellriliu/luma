import { useEffect, useRef } from 'react';
import { useSnackbar } from 'notistack';
import { getAudio } from '@/lib/audioController';
import { resolveAudioUrl } from '@/lib/toneAudio';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  next,
  prev,
  selectCurrentTrack,
  setDuration,
  setError,
  setPlaying,
  setPosition,
  trackEnded,
} from '@/store/playerSlice';
import type { AppDispatch } from '@/store';
import { ru } from '@/i18n/ru';

/** play() может быть отклонён политикой автозапуска или прерван сменой источника */
async function safePlay(audio: HTMLAudioElement, dispatch: AppDispatch): Promise<void> {
  try {
    await audio.play();
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    dispatch(setPlaying(false));
  }
}

/**
 * Невидимый «движок»: связывает Redux (player) с единственным HTMLAudioElement.
 * В исходнике время считалось через pygame.get_pos() и было неточным —
 * здесь используются timeupdate / currentTime / duration.
 * Точки расширения Этапа 5: события listen (старт/конец/skip) отправляются отсюда.
 */
export function AudioEngine(): null {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const track = useAppSelector(selectCurrentTrack);
  const isPlaying = useAppSelector((s) => s.player.isPlaying);
  const volume = useAppSelector((s) => s.player.volume);
  const playToken = useAppSelector((s) => s.player.playToken);
  const error = useAppSelector((s) => s.player.error);

  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;
  const audioUrl = track?.audioUrl ?? null;

  // События элемента audio → Redux
  useEffect(() => {
    const audio = getAudio();
    const onTime = (): void => {
      dispatch(setPosition(audio.currentTime));
    };
    const onMeta = (): void => {
      if (Number.isFinite(audio.duration)) dispatch(setDuration(audio.duration));
    };
    const onEnded = (): void => {
      dispatch(trackEnded());
    };
    const onError = (): void => {
      // Очистка src тоже порождает error — игнорируем
      if (audio.getAttribute('src')) dispatch(setError(ru.player.loadError));
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('durationchange', onMeta);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('durationchange', onMeta);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [dispatch]);

  // Смена трека или перезапуск (playToken): загрузить источник с начала
  useEffect(() => {
    const audio = getAudio();
    if (audioUrl === null) {
      if (audio.getAttribute('src')) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      return;
    }
    if (audioUrl === '') {
      // Трек добавлен без файла (например, seed --no-audio)
      audio.pause();
      dispatch(setError(ru.player.noAudio));
      return;
    }
    audio.src = resolveAudioUrl(audioUrl); // `demo:…` → синтезированный тон
    if (playingRef.current) void safePlay(audio, dispatch);
  }, [audioUrl, playToken, dispatch]);

  // Пауза / воспроизведение
  useEffect(() => {
    if (audioUrl === null) return;
    const audio = getAudio();
    if (isPlaying) {
      void safePlay(audio, dispatch);
    } else {
      audio.pause();
    }
  }, [isPlaying, audioUrl, dispatch]);

  // Громкость
  useEffect(() => {
    getAudio().volume = volume;
  }, [volume]);

  // Ошибка загрузки → toast
  useEffect(() => {
    if (error) enqueueSnackbar(error, { variant: 'error' });
  }, [error, enqueueSnackbar]);

  // Media Session: медиаклавиши, экран блокировки на мобильных
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata =
      track === null
        ? null
        : new MediaMetadata({
            title: track.title,
            artist: track.artistName,
            album: track.albumTitle,
            artwork: track.coverUrl ? [{ src: track.coverUrl }] : [],
          });
  }, [track]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const session = navigator.mediaSession;
    session.setActionHandler('play', () => dispatch(setPlaying(true)));
    session.setActionHandler('pause', () => dispatch(setPlaying(false)));
    session.setActionHandler('previoustrack', () => dispatch(prev()));
    session.setActionHandler('nexttrack', () => dispatch(next()));
    return () => {
      session.setActionHandler('play', null);
      session.setActionHandler('pause', null);
      session.setActionHandler('previoustrack', null);
      session.setActionHandler('nexttrack', null);
    };
  }, [dispatch]);

  return null;
}
