import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  AnalyticsTimeoutError,
  fetchActivity,
  fetchArtistStats,
  fetchGenreStats,
  type ActivityData,
  type ArtistStat,
  type GenreStat,
  type Period,
} from '@/lib/analyticsApi';
import { ru } from '@/i18n/ru';
import { presetRange } from '@/lib/period';

export type PeriodPreset = '7' | '30' | '90' | '365' | 'custom';
export type StatsStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface StatsState {
  preset: PeriodPreset;
  from: string;
  to: string;
  status: StatsStatus;
  error: string | null;
  genres: GenreStat[];
  artists: ArtistStat[];
  activity: ActivityData;
  /** Последний запущенный запрос: устаревшие ответы игнорируются */
  requestId: string | null;
}

const initialRange = presetRange(30, new Date());

const initialState: StatsState = {
  preset: '30',
  from: initialRange.from,
  to: initialRange.to,
  status: 'idle',
  error: null,
  genres: [],
  artists: [],
  activity: { byDay: [], heatmap: [] },
  requestId: null,
};

interface StatsPayload {
  genres: GenreStat[];
  artists: ArtistStat[];
  activity: ActivityData;
}

/** Три запроса выполняются параллельно — график перестраивается за время самого медленного */
export const loadStats = createAsyncThunk<StatsPayload, Period, { rejectValue: string }>(
  'stats/load',
  async (period, { rejectWithValue }) => {
    try {
      const [genres, artists, activity] = await Promise.all([
        fetchGenreStats(period),
        fetchArtistStats(period),
        fetchActivity(period),
      ]);
      return { genres, artists, activity };
    } catch (error) {
      return rejectWithValue(error instanceof AnalyticsTimeoutError ? ru.stats.timeout : ru.stats.error);
    }
  },
);

const statsSlice = createSlice({
  name: 'stats',
  initialState,
  reducers: {
    /** Выбор готового периода (7/30/90/365 дней), даты считаются от сегодняшнего дня */
    selectPreset(state, action: PayloadAction<{ preset: Exclude<PeriodPreset, 'custom'>; from: string; to: string }>) {
      state.preset = action.payload.preset;
      state.from = action.payload.from;
      state.to = action.payload.to;
    },
    selectCustomRange(state, action: PayloadAction<{ from: string; to: string }>) {
      state.preset = 'custom';
      state.from = action.payload.from;
      state.to = action.payload.to;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadStats.pending, (state, action) => {
        state.status = 'loading';
        state.error = null;
        state.requestId = action.meta.requestId;
      })
      .addCase(loadStats.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = 'ready';
        state.genres = action.payload.genres;
        state.artists = action.payload.artists;
        state.activity = action.payload.activity;
      })
      .addCase(loadStats.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = 'error';
        state.error = action.payload ?? ru.stats.error;
      });
  },
});

export const { selectPreset, selectCustomRange } = statsSlice.actions;
export default statsSlice.reducer;
