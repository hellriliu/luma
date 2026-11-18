import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { LibraryCollection } from '@/types/library';
import type { PlayerTrack } from '@/types/player';
import type { RootState } from './index';

export type LibraryStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface LibraryState {
  status: LibraryStatus;
  /** Кэш треков, на которые ссылаются плейлисты и история */
  tracksById: Record<string, PlayerTrack>;
  /** id треков, которых больше нет в каталоге */
  missingTrackIds: string[];
  collections: LibraryCollection[];
}

const initialState: LibraryState = {
  status: 'idle',
  tracksById: {},
  missingTrackIds: [],
  collections: [],
};

const findCollection = (state: LibraryState, id: string): LibraryCollection | undefined =>
  state.collections.find((c) => c.id === id);

/**
 * Источник истины — снимки Firestore (collectionsSynced). Остальные редьюсеры
 * применяют изменение сразу (оптимистично); если запись отклонена сервером,
 * Firestore откатывает локальную запись и присылает исправленный снимок.
 */
const librarySlice = createSlice({
  name: 'library',
  initialState,
  reducers: {
    libraryLoading(state) {
      state.status = 'loading';
    },
    libraryFailed(state) {
      state.status = 'error';
    },
    /** Выход из аккаунта: очистка медиатеки */
    libraryReset() {
      return initialState;
    },
    /**
     * Снимок плейлистов из Firestore. synced=false — это пустой ответ локального кэша:
     * ждём ответа сервера, чтобы не показывать «плейлист не найден».
     */
    collectionsSynced(state, action: PayloadAction<{ collections: LibraryCollection[]; synced: boolean }>) {
      state.collections = action.payload.collections;
      if (action.payload.synced) state.status = 'ready';
    },
    tracksCached(state, action: PayloadAction<PlayerTrack[]>) {
      for (const track of action.payload) state.tracksById[track.id] = track;
    },
    tracksMissing(state, action: PayloadAction<string[]>) {
      for (const id of action.payload) {
        if (!state.missingTrackIds.includes(id)) state.missingTrackIds.push(id);
      }
    },
    /** Лайк/анлайк = добавить/убрать трек в системном плейлисте «Любимые треки» */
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
    addCollection(state, action: PayloadAction<{ id: string; name: string }>) {
      state.collections.push({
        id: action.payload.id,
        name: action.payload.name,
        kind: 'playlist',
        special: null,
        trackIds: [],
      });
    },
    renameCollection(state, action: PayloadAction<{ collectionId: string; name: string }>) {
      const collection = findCollection(state, action.payload.collectionId);
      if (collection && collection.special === null) collection.name = action.payload.name;
    },
    removeCollection(state, action: PayloadAction<string>) {
      state.collections = state.collections.filter((c) => c.id !== action.payload || c.special !== null);
    },
    addTrackToCollection(state, action: PayloadAction<{ collectionId: string; track: PlayerTrack }>) {
      const { collectionId, track } = action.payload;
      const collection = findCollection(state, collectionId);
      if (collection && !collection.trackIds.includes(track.id)) {
        state.tracksById[track.id] = track;
        collection.trackIds.push(track.id);
      }
    },
    removeTrackFromCollection(state, action: PayloadAction<{ collectionId: string; trackId: string }>) {
      const collection = findCollection(state, action.payload.collectionId);
      if (collection) {
        collection.trackIds = collection.trackIds.filter((id) => id !== action.payload.trackId);
      }
    },
  },
});

export const {
  libraryLoading,
  libraryFailed,
  libraryReset,
  collectionsSynced,
  tracksCached,
  tracksMissing,
  toggleLike,
  addCollection,
  renameCollection,
  removeCollection,
  addTrackToCollection,
  removeTrackFromCollection,
} = librarySlice.actions;
export default librarySlice.reducer;

// ---------- Селекторы ----------
export const selectLibraryStatus = (state: RootState): LibraryStatus => state.library.status;
export const selectCollections = (state: RootState): LibraryCollection[] => state.library.collections;
export const selectTracksById = (state: RootState): Record<string, PlayerTrack> => state.library.tracksById;
export const selectMissingTrackIds = (state: RootState): string[] => state.library.missingTrackIds;

export const selectAllTracks = createSelector([selectTracksById], (byId) => Object.values(byId));

/** Множество id лайкнутых треков — для O(1)-проверки в списках */
export const selectLikedSet = createSelector([selectCollections], (collections) => {
  const favorites = collections.find((c) => c.special === 'favorites');
  return new Set<string>(favorites?.trackIds ?? []);
});
