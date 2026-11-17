import { useCallback } from 'react';
import { useSnackbar } from 'notistack';
import { fetchLibrary } from '@/lib/libraryService';
import { ru } from '@/i18n/ru';
import { useAppDispatch, useAppSelector, useAppStore } from '@/store/hooks';
import { libraryFailed, libraryLoaded, libraryLoading } from '@/store/librarySlice';

/**
 * Загрузка/обновление медиатеки (кнопка 🔄 и первичная загрузка).
 * showToast=false — тихая первичная загрузка.
 */
export function useLibraryLoader(): (showToast: boolean) => Promise<void> {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const { enqueueSnackbar } = useSnackbar();

  return useCallback(
    async (showToast: boolean) => {
      if (uid === null) return;
      // Этап 3: медиатека живёт только в памяти — повторная загрузка стёрла бы лайки.
      // Этап 4: данные придут из Firestore, и обновление станет настоящим.
      if (store.getState().library.collections.length > 0) {
        if (showToast) enqueueSnackbar(ru.toasts.libraryRefreshed, { variant: 'success' });
        return;
      }
      dispatch(libraryLoading());
      try {
        const data = await fetchLibrary(uid);
        dispatch(libraryLoaded(data));
        if (showToast) enqueueSnackbar(ru.toasts.libraryRefreshed, { variant: 'success' });
      } catch {
        dispatch(libraryFailed());
        enqueueSnackbar(ru.toasts.libraryFailed, { variant: 'error' });
      }
    },
    [dispatch, store, uid, enqueueSnackbar],
  );
}
