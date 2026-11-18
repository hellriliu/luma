import { useMemo } from 'react';
import { useSnackbar } from 'notistack';
import { ru } from '@/i18n/ru';
import { errorMessage } from '@/lib/errors';
import {
  createPlaylistDoc,
  deletePlaylistDoc,
  newPlaylistId,
  renamePlaylistDoc,
  setTrackInPlaylist,
} from '@/lib/libraryService';
import { useAppDispatch, useAppSelector, useAppStore } from '@/store/hooks';
import {
  addCollection,
  addTrackToCollection,
  removeCollection,
  removeTrackFromCollection,
  renameCollection,
  toggleLike as applyLike,
} from '@/store/librarySlice';
import type { PlayerTrack } from '@/types/player';

export interface LibraryActions {
  toggleLike: (track: PlayerTrack) => void;
  createPlaylist: (name: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string, name: string) => void;
  addTrack: (collectionId: string, track: PlayerTrack) => void;
  removeTrack: (collectionId: string, trackId: string) => void;
}

/**
 * Действия над медиатекой: сначала мгновенное (оптимистичное) изменение в Redux,
 * затем запись в Firestore. При ошибке показывается toast, а Firestore откатывает
 * локальную запись и присылает исправленный снимок (см. LibrarySync).
 */
export function useLibraryActions(): LibraryActions {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const { enqueueSnackbar } = useSnackbar();

  return useMemo<LibraryActions>(() => {
    const fail = (error: unknown): void => {
      enqueueSnackbar(errorMessage(error), { variant: 'error' });
    };

    return {
      toggleLike(track) {
        const favorites = store.getState().library.collections.find((c) => c.special === 'favorites');
        if (uid === null || favorites === undefined) return;
        const liked = favorites.trackIds.includes(track.id);
        dispatch(applyLike(track));
        setTrackInPlaylist(favorites.id, track.id, !liked).catch(fail);
      },
      createPlaylist(name) {
        if (uid === null) return;
        const id = newPlaylistId();
        dispatch(addCollection({ id, name }));
        createPlaylistDoc(uid, id, name).catch(fail);
        enqueueSnackbar(ru.toasts.playlistCreated(name), { variant: 'success' });
      },
      renamePlaylist(id, name) {
        dispatch(renameCollection({ collectionId: id, name }));
        renamePlaylistDoc(id, name).catch(fail);
        enqueueSnackbar(ru.toasts.playlistRenamed(name), { variant: 'success' });
      },
      deletePlaylist(id, name) {
        dispatch(removeCollection(id));
        deletePlaylistDoc(id).catch(fail);
        enqueueSnackbar(ru.toasts.playlistDeleted(name), { variant: 'success' });
      },
      addTrack(collectionId, track) {
        dispatch(addTrackToCollection({ collectionId, track }));
        setTrackInPlaylist(collectionId, track.id, true).catch(fail);
      },
      removeTrack(collectionId, trackId) {
        const name = store.getState().library.collections.find((c) => c.id === collectionId)?.name ?? '';
        dispatch(removeTrackFromCollection({ collectionId, trackId }));
        setTrackInPlaylist(collectionId, trackId, false).catch(fail);
        enqueueSnackbar(ru.toasts.trackRemoved(name), { variant: 'info' });
      },
    };
  }, [dispatch, store, uid, enqueueSnackbar]);
}
