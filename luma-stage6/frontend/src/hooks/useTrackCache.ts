import { useCallback } from 'react';
import { fetchTracksByIds } from '@/lib/catalogService';
import { useAppDispatch, useAppStore } from '@/store/hooks';
import { tracksCached, tracksMissing } from '@/store/librarySlice';

/** Догружает данные треков по id в общий кэш (tracksById); уже известные не запрашивает */
export function useTrackCache(): (ids: readonly string[]) => Promise<void> {
  const dispatch = useAppDispatch();
  const store = useAppStore();

  return useCallback(
    async (ids) => {
      const { tracksById, missingTrackIds } = store.getState().library;
      const needed = ids.filter((id) => tracksById[id] === undefined && !missingTrackIds.includes(id));
      if (needed.length === 0) return;
      const { tracks, missing } = await fetchTracksByIds(needed);
      dispatch(tracksCached(tracks));
      if (missing.length > 0) dispatch(tracksMissing(missing));
    },
    [dispatch, store],
  );
}
