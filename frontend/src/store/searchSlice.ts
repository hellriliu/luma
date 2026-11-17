import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { searchCatalog, type SearchResults } from '@/lib/catalogService';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';

export type SearchType = 'all' | 'tracks' | 'artists' | 'albums';
export type SearchStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface SearchState {
  query: string;
  type: SearchType;
  status: SearchStatus;
  tracks: CatalogTrack[];
  artists: ArtistItem[];
  albums: AlbumItem[];
  /** Последний запущенный запрос: устаревшие ответы игнорируются */
  requestId: string | null;
}

const initialState: SearchState = {
  query: '',
  type: 'all',
  status: 'idle',
  tracks: [],
  artists: [],
  albums: [],
  requestId: null,
};

export const runSearch = createAsyncThunk<SearchResults, string>('search/run', (query) => searchCatalog(query));

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    setSearchType(state, action: PayloadAction<SearchType>) {
      state.type = action.payload;
    },
    clearSearch(state) {
      state.query = '';
      state.status = 'idle';
      state.tracks = [];
      state.artists = [];
      state.albums = [];
      state.requestId = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(runSearch.pending, (state, action) => {
        state.status = 'loading';
        state.query = action.meta.arg;
        state.requestId = action.meta.requestId;
      })
      .addCase(runSearch.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = 'ready';
        state.tracks = action.payload.tracks;
        state.artists = action.payload.artists;
        state.albums = action.payload.albums;
      })
      .addCase(runSearch.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.status = 'error';
      });
  },
});

export const { setSearchType, clearSearch } = searchSlice.actions;
export default searchSlice.reducer;
