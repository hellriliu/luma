import { useCallback, useEffect, useRef, useState } from 'react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { ru } from '@/i18n/ru';
import { fetchTracksByIds } from '@/lib/catalogService';
import { fetchListenPage } from '@/lib/historyService';
import { useAppDispatch, useAppStore } from '@/store/hooks';
import { tracksCached, tracksMissing } from '@/store/librarySlice';
import type { ListenItem } from '@/types/history';

interface ListenHistory {
  items: ListenItem[];
  loading: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => void;
}

/** История прослушиваний с подгрузкой страниц; данные треков кладутся в общий кэш */
export function useListenHistory(uid: string): ListenHistory {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const [items, setItems] = useState<ListenItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const cursorRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const busyRef = useRef(false);

  const loadMore = useCallback(() => {
    if (busyRef.current) return;
    busyRef.current = true;
    setLoading(true);
    setError(null);
    (async () => {
      const page = await fetchListenPage(uid, cursorRef.current);
      const { tracksById, missingTrackIds } = store.getState().library;
      const needed = page.items
        .map((item) => item.trackId)
        .filter((id) => tracksById[id] === undefined && !missingTrackIds.includes(id));
      const { tracks, missing } = await fetchTracksByIds(needed);
      dispatch(tracksCached(tracks));
      if (missing.length > 0) dispatch(tracksMissing(missing));
      cursorRef.current = page.cursor;
      setItems((prev) => [...prev, ...page.items]);
      setHasMore(page.hasMore);
    })()
      .catch(() => setError(ru.detail.loadError))
      .finally(() => {
        busyRef.current = false;
        setLoading(false);
      });
  }, [uid, dispatch, store]);

  useEffect(() => {
    loadMore();
  }, [loadMore]);

  return { items, loading, hasMore, error, loadMore };
}
