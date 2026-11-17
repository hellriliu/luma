import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PlayerTrack, RepeatMode } from '@/types/player';
import type { RootState } from './index';

export interface PlayerState {
  queue: PlayerTrack[];         // порядок воспроизведения (с учётом shuffle)
  originalQueue: PlayerTrack[]; // исходный порядок (для выключения shuffle)
  currentIndex: number;         // -1 — трек не выбран
  contextLabel: string;         // откуда играет (название плейлиста)
  isPlaying: boolean;
  volume: number;               // 0..1, по умолчанию 0.5 как в исходнике
  shuffle: boolean;
  repeat: RepeatMode;
  positionSec: number;
  durationSec: number;
  /** Растёт при каждом (пере)запуске трека; AudioEngine перезагружает источник */
  playToken: number;
  error: string | null;
}

const initialState: PlayerState = {
  queue: [],
  originalQueue: [],
  currentIndex: -1,
  contextLabel: '',
  isPlaying: false,
  volume: 0.5,
  shuffle: false,
  repeat: 'off',
  positionSec: 0,
  durationSec: 0,
  playToken: 0,
  error: null,
};

// ---------- Вспомогательные функции ----------

/** Детерминированный ГПСЧ (mulberry32): редьюсер остаётся чистым */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const rng = mulberry32(seed);
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a !== undefined && b !== undefined) {
      result[i] = b;
      result[j] = a;
    }
  }
  return result;
}

const randomSeed = (): number => Math.floor(Math.random() * 0x100000000);

/** Запуск текущего трека очереди с начала */
function startPlayback(state: PlayerState): void {
  const track = state.queue[state.currentIndex];
  state.isPlaying = track !== undefined;
  state.positionSec = 0;
  state.durationSec = track?.durationSec ?? 0;
  state.playToken += 1;
  state.error = null;
}

interface SetQueuePayload {
  tracks: PlayerTrack[];
  startIndex: number;
  contextLabel: string;
  seed: number;
}

const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    /**
     * Очередь строится из открытого плейлиста/результатов поиска (а не из общего
     * списка, как в исходнике) и запускает трек startIndex.
     */
    setQueue: {
      reducer(state, action: PayloadAction<SetQueuePayload>) {
        const { tracks, startIndex, contextLabel, seed } = action.payload;
        const start = tracks[startIndex];
        if (start === undefined) return;
        state.originalQueue = tracks;
        state.contextLabel = contextLabel;
        if (state.shuffle) {
          state.queue = [start, ...shuffled(tracks.filter((t) => t.id !== start.id), seed)];
          state.currentIndex = 0;
        } else {
          state.queue = tracks;
          state.currentIndex = startIndex;
        }
        startPlayback(state);
      },
      prepare(payload: Omit<SetQueuePayload, 'seed'>) {
        return { payload: { ...payload, seed: randomSeed() } };
      },
    },
    /** Переход к треку очереди по индексу (клик в панели «Очередь») */
    playIndex(state, action: PayloadAction<number>) {
      if (state.queue[action.payload] === undefined) return;
      state.currentIndex = action.payload;
      startPlayback(state);
    },
    togglePlay(state) {
      if (state.currentIndex < 0) return;
      state.isPlaying = !state.isPlaying;
    },
    setPlaying(state, action: PayloadAction<boolean>) {
      state.isPlaying = action.payload && state.currentIndex >= 0;
    },
    /** Ручной «следующий»: по кругу, как next_track в исходнике */
    next(state) {
      if (state.queue.length === 0) return;
      state.currentIndex = (state.currentIndex + 1) % state.queue.length;
      startPlayback(state);
    },
    /** Ручной «предыдущий» (перемотку в начало при >3 с делает PlayerBar) */
    prev(state) {
      if (state.queue.length === 0) return;
      state.currentIndex = (state.currentIndex - 1 + state.queue.length) % state.queue.length;
      startPlayback(state);
    },
    /** Естественное окончание трека: учитывает repeat */
    trackEnded(state) {
      if (state.currentIndex < 0) return;
      if (state.repeat === 'one') {
        startPlayback(state);
        return;
      }
      const isLast = state.currentIndex >= state.queue.length - 1;
      if (!isLast) {
        state.currentIndex += 1;
        startPlayback(state);
      } else if (state.repeat === 'all') {
        state.currentIndex = 0;
        startPlayback(state);
      } else {
        // Конец очереди при repeat=off: остановиться, трек готов с 0:00
        state.isPlaying = false;
        state.positionSec = 0;
        state.playToken += 1;
      }
    },
    setPosition(state, action: PayloadAction<number>) {
      state.positionSec = action.payload;
    },
    setDuration(state, action: PayloadAction<number>) {
      state.durationSec = action.payload;
    },
    setVolume(state, action: PayloadAction<number>) {
      state.volume = Math.min(1, Math.max(0, action.payload));
    },
    toggleShuffle: {
      reducer(state, action: PayloadAction<number>) {
        state.shuffle = !state.shuffle;
        const current = state.queue[state.currentIndex];
        if (current === undefined) return;
        if (state.shuffle) {
          state.queue = [
            current,
            ...shuffled(state.originalQueue.filter((t) => t.id !== current.id), action.payload),
          ];
          state.currentIndex = 0;
        } else {
          state.queue = state.originalQueue;
          const index = state.originalQueue.findIndex((t) => t.id === current.id);
          state.currentIndex = index >= 0 ? index : 0;
        }
      },
      prepare() {
        return { payload: randomSeed() };
      },
    },
    /** off → all → one → off */
    cycleRepeat(state) {
      state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
    },
    setError(state, action: PayloadAction<string>) {
      state.error = action.payload;
      state.isPlaying = false;
    },
    /** Полный сброс (выход из аккаунта, Этап 3) */
    resetPlayer() {
      return initialState;
    },
  },
});

export const {
  setQueue,
  playIndex,
  togglePlay,
  setPlaying,
  next,
  prev,
  trackEnded,
  setPosition,
  setDuration,
  setVolume,
  toggleShuffle,
  cycleRepeat,
  setError,
  resetPlayer,
} = playerSlice.actions;
export default playerSlice.reducer;

export const selectCurrentTrack = (state: RootState): PlayerTrack | null =>
  state.player.queue[state.player.currentIndex] ?? null;
