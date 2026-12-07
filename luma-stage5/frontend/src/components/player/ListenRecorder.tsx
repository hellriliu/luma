import { useCallback, useEffect, useRef } from 'react';
import { getAudio } from '@/lib/audioController';
import { enqueueListen, flushListens } from '@/lib/eventQueue';
import { ListenTracker, type ListenEvent } from '@/lib/listenTracker';
import { hasPlayed, markPlayed } from '@/lib/playedTracks';
import { useAppSelector, useAppStore } from '@/store/hooks';
import { selectCurrentTrack } from '@/store/playerSlice';

const FLUSH_INTERVAL_MS = 30_000;
const PENDING_KEY = 'luma:pending-listen';

const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

/** Проверка формы события, прочитанного из localStorage */
function parseEvent(raw: string | null): ListenEvent | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const e = value as Record<string, unknown>;
    if (
      typeof e['id'] === 'string' &&
      typeof e['userId'] === 'string' &&
      typeof e['trackId'] === 'string' &&
      typeof e['startedAtMs'] === 'number' &&
      typeof e['listenedSec'] === 'number' &&
      typeof e['completionPercent'] === 'number' &&
      typeof e['isRepeat'] === 'boolean' &&
      typeof e['skipped'] === 'boolean'
    ) {
      return {
        id: e['id'],
        userId: e['userId'],
        trackId: e['trackId'],
        startedAtMs: e['startedAtMs'],
        listenedSec: e['listenedSec'],
        completionPercent: e['completionPercent'],
        isRepeat: e['isRepeat'],
        skipped: e['skipped'],
      };
    }
  } catch {
    // повреждённые данные игнорируем
  }
  return null;
}

/**
 * Невидимый компонент: записывает прослушивания (старт, окончание, пропуск) и
 * отправляет их в Firestore через очередь IndexedDB. Каждое прослушивание — один документ
 * listens: userId, trackId, startedAt, listenedSec, completionPercent, isRepeat, skipped.
 */
export function ListenRecorder(): null {
  const store = useAppStore();
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const trackId = useAppSelector((state) => selectCurrentTrack(state)?.id ?? null);
  const playToken = useAppSelector((state) => state.player.playToken);

  const trackerRef = useRef<ListenTracker | null>(null);
  const uidRef = useRef(uid);
  uidRef.current = uid;

  const getTracker = useCallback((): ListenTracker => {
    trackerRef.current ??= new ListenTracker(newId);
    return trackerRef.current;
  }, []);

  /** Сохраняет событие в очередь и пробует отправить */
  const commit = useCallback((event: ListenEvent | null): void => {
    if (event === null) return;
    markPlayed(event.userId, event.trackId);
    void enqueueListen(event).then(() => {
      const current = uidRef.current;
      if (current !== null) void flushListens(current);
    });
  }, []);

  // События элемента audio: старт сессии, подсчёт времени, окончание трека
  useEffect(() => {
    const audio = getAudio();
    const tracker = getTracker();

    const onPlaying = (): void => {
      const user = uidRef.current;
      const track = selectCurrentTrack(store.getState());
      if (user === null || track === null) return;
      if (tracker.currentTrackId === track.id) return; // продолжение после паузы/буферизации
      commit(tracker.finish('switched'));
      tracker.start({
        userId: user,
        trackId: track.id,
        durationSec: Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : track.durationSec,
        nowMs: Date.now(),
        isRepeat: hasPlayed(user, track.id),
      });
    };
    const onTimeUpdate = (): void => {
      if (!audio.paused) tracker.tick(audio.currentTime);
    };
    const onEnded = (): void => {
      commit(tracker.finish('ended', Number.isFinite(audio.duration) ? audio.duration : undefined));
    };

    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
    };
  }, [store, getTracker, commit]);

  // Смена трека или перезапуск (skip, next, prev, новая очередь, выход) закрывает сессию
  useEffect(() => {
    commit(getTracker().finish('switched'));
  }, [trackId, playToken, getTracker, commit]);

  // Закрытие вкладки: синхронно сохраняем незавершённое прослушивание в localStorage
  useEffect(() => {
    const onPageHide = (): void => {
      const event = getTracker().peek();
      if (event === null) return;
      try {
        localStorage.setItem(PENDING_KEY, JSON.stringify(event));
      } catch {
        // нет места/доступа — потеряем только последнее прослушивание
      }
    };
    // Страница восстановлена из bfcache — сессия жива, запись из pagehide не нужна
    const onPageShow = (e: PageTransitionEvent): void => {
      if (e.persisted) {
        try {
          localStorage.removeItem(PENDING_KEY);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [getTracker]);

  // Вход пользователя: восстановить прерванное прослушивание, отправить очередь,
  // затем — по таймеру и при восстановлении сети
  useEffect(() => {
    if (uid === null) return undefined;

    try {
      const pending = parseEvent(localStorage.getItem(PENDING_KEY));
      if (pending !== null && pending.userId === uid) {
        localStorage.removeItem(PENDING_KEY);
        commit(pending);
      }
    } catch {
      // localStorage недоступен
    }

    const flush = (): void => void flushListens(uid);
    flush();
    const timer = setInterval(flush, FLUSH_INTERVAL_MS);
    window.addEventListener('online', flush);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', flush);
    };
  }, [uid, commit]);

  return null;
}
