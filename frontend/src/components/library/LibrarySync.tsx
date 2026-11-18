import { useEffect } from 'react';
import { onSnapshot } from 'firebase/firestore';
import { useSnackbar } from 'notistack';
import { ru } from '@/i18n/ru';
import { fetchTracksByIds } from '@/lib/catalogService';
import { errorMessage } from '@/lib/errors';
import { ensureFavorites, mapPlaylists, playlistsQuery } from '@/lib/libraryService';
import { useAppDispatch, useAppSelector, useAppStore } from '@/store/hooks';
import {
  collectionsSynced,
  libraryFailed,
  libraryLoading,
  tracksCached,
  tracksMissing,
} from '@/store/librarySlice';

/**
 * Подписка на плейлисты пользователя в реальном времени (изменения с другого
 * устройства появляются сразу) + подгрузка данных треков, на которые они ссылаются.
 * Системный плейлист «Любимые треки» создаётся при первом входе.
 */
export function LibrarySync(): null {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const { enqueueSnackbar } = useSnackbar();

  useEffect(() => {
    if (uid === null) return undefined;
    dispatch(libraryLoading());

    let disposed = false;
    let creatingFavorites = false;
    const inflight = new Set<string>();

    const unsubscribe = onSnapshot(
      playlistsQuery(uid),
      (snapshot) => {
        const collections = mapPlaylists(snapshot);
        const fromCache = snapshot.metadata.fromCache;

        // Избранного нет на сервере — создаём (ответ кэша не считается)
        if (!fromCache && !creatingFavorites && !collections.some((c) => c.special === 'favorites')) {
          creatingFavorites = true;
          ensureFavorites(uid)
            .catch((error: unknown) => enqueueSnackbar(errorMessage(error), { variant: 'error' }))
            .finally(() => {
              creatingFavorites = false;
            });
        }

        // Пустой ответ локального кэша — ещё не «готово», ждём сервер
        dispatch(collectionsSynced({ collections, synced: !fromCache || collections.length > 0 }));

        const { tracksById, missingTrackIds } = store.getState().library;
        const needed = collections
          .flatMap((c) => c.trackIds)
          .filter((id) => tracksById[id] === undefined && !missingTrackIds.includes(id) && !inflight.has(id));
        if (needed.length === 0) return;

        needed.forEach((id) => inflight.add(id));
        fetchTracksByIds(needed)
          .then(({ tracks, missing }) => {
            if (disposed) return;
            dispatch(tracksCached(tracks));
            if (missing.length > 0) dispatch(tracksMissing(missing));
          })
          .catch((error: unknown) => enqueueSnackbar(errorMessage(error), { variant: 'error' }))
          .finally(() => needed.forEach((id) => inflight.delete(id)));
      },
      (error) => {
        dispatch(libraryFailed());
        enqueueSnackbar(errorMessage(error), { variant: 'error' });
      },
    );

    return () => {
      disposed = true;
      unsubscribe();
    };
  }, [uid, dispatch, store, enqueueSnackbar]);

  return null;
}
