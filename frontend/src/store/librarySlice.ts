import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { LibraryCollection, LibraryData } from '@/types/library';
import type { PlayerTrack } from '@/types/player';
import type { RootState } from './index';

export type LibraryStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface LibraryState {
  status: LibraryStatus;
  tracksById: Record<string, PlayerTrack>;
  collections: LibraryCollection[];
}

const initialState: LibraryState = {
  status: 'idle',
  tracksById: {},
  collections: [],
};

const librarySlice = createSlice({
  name: 'library',
  initialState,
  reducers: {
    libraryLoading(state) {
      state.status = 'loading';
    },
    libraryLoaded(state, action: PayloadAction<LibraryData>) {
      state.status = 'ready';
      state.tracksById = Object.fromEntries(action.payload.tracks.map((t) => [t.id, t]));
      state.collections = action.payload.collections;
    },
    libraryFailed(state) {
      state.status = 'error';
    },
    /** Выход из аккаунта: очистка медиатеки */
    libraryReset() {
      return initialState;
    },
    /**
     * Лайк/анлайк = добавить/убрать трек в системном плейлисте «Любимые треки».
     * Трек кладётся в кэш tracksById, чтобы страница избранного могла его показать.
     */
    toggleLike(state, action: PayloadAction<PlayerTrack>) {
      const favorites = state.collections.find((c) => c.special === 'favorites');
      if (!favorites) return;
      const track = action.payload;
      state.tracksById[track.id] = track;
      const index = favorites.trackIds.indexOf(track.id);
      if (index >= 0) {
        favorites.trackIds.splice(index, 1);
      } else {
        favorites.trackIds.push(track.id);
      }
    },
    /** Локальное создание плейлиста (Этап 4 заменит запись в Firestore) */
    addCollection: {
      reducer(state, action: PayloadAction<{ id: string; name: string }>) {
        state.collections.push({
          id: action.payload.id,
          name: action.payload.name,
          kind: 'playlist',
          special: null,
          trackIds: [],
        });
      },
      prepare(name: string) {
        return { payload: { id: `local_${Date.now().toString(36)}`, name } };
      },
    },
    addTrackToCollection(state, action: PayloadAction<{ collectionId: string; track: PlayerTrack }>) {
      const { collectionId, track } = action.payload;
      const collection = state.collections.find((c) => c.id === collectionId);
      if (collection && !collection.trackIds.includes(track.id)) {
        state.tracksById[track.id] = track;
        collection.trackIds.push(track.id);
      }
    },
  },
});

export const {
  libraryLoading,
  libraryLoaded,
  libraryFailed,
  libraryReset,
  toggleLike,
  addCollection,
  addTrackToCollection,
} = librarySlice.actions;
export default librarySlice.reducer;

// ---------- Селекторы ----------
export const selectLibraryStatus = (state: RootState): LibraryStatus => state.library.status;
export const selectCollections = (state: RootState): LibraryCollection[] => state.library.collections;
export const selectTracksById = (state: RootState): Record<string, PlayerTrack> => state.library.tracksById;

export const selectAllTracks = createSelector([selectTracksById], (byId) => Object.values(byId));

/** Множество id лайкнутых треков — для O(1)-проверки в списках */
export const selectLikedSet = createSelector([selectCollections], (collections) => {
  const favorites = collections.find((c) => c.special === 'favorites');
  return new Set<string>(favorites?.trackIds ?? []);
});
