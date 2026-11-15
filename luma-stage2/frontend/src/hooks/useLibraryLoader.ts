import { useCallback } from 'react';
import { useSnackbar } from 'notistack';
import { fetchLibrary } from '@/lib/libraryService';
import { ru } from '@/i18n/ru';
import { useAppDispatch } from '@/store/hooks';
import { libraryFailed, libraryLoaded, libraryLoading } from '@/store/librarySlice';

/**
 * Загрузка/обновление медиатеки (кнопка 🔄 и первичная загрузка).
 * showToast=false — тихая первичная загрузка.
 */
export function useLibraryLoader(): (showToast: boolean) => Promise<void> {
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();

  return useCallback(
    async (showToast: boolean) => {
      dispatch(libraryLoading());
      try {
        const data = await fetchLibrary();
        dispatch(libraryLoaded(data));
        if (showToast) enqueueSnackbar(ru.toasts.libraryRefreshed, { variant: 'success' });
      } catch {
        dispatch(libraryFailed());
        enqueueSnackbar(ru.toasts.libraryFailed, { variant: 'error' });
      }
    },
    [dispatch, enqueueSnackbar],
  );
}
