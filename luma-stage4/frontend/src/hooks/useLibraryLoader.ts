import { useCallback } from 'react';
import { getDocsFromServer } from 'firebase/firestore';
import { useSnackbar } from 'notistack';
import { ru } from '@/i18n/ru';
import { playlistsQuery } from '@/lib/libraryService';
import { useAppSelector } from '@/store/hooks';

/**
 * Кнопка 🔄: принудительно читает плейлисты с сервера. Слушатель LibrarySync
 * получает свежие данные и обновляет интерфейс сам.
 */
export function useLibraryLoader(): (showToast: boolean) => Promise<void> {
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const { enqueueSnackbar } = useSnackbar();

  return useCallback(
    async (showToast: boolean) => {
      if (uid === null) return;
      try {
        await getDocsFromServer(playlistsQuery(uid));
        if (showToast) enqueueSnackbar(ru.toasts.libraryRefreshed, { variant: 'success' });
      } catch {
        enqueueSnackbar(ru.toasts.libraryFailed, { variant: 'error' });
      }
    },
    [uid, enqueueSnackbar],
  );
}
