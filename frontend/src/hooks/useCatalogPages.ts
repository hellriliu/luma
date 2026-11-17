import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTrackPage } from '@/lib/catalogService';
import { ru } from '@/i18n/ru';
import type { CatalogTrack } from '@/types/catalog';
import type { QueryDocumentSnapshot, DocumentData } from 'firebase/firestore';

interface CatalogPages {
  tracks: CatalogTrack[];
  loading: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => void;
  retry: () => void;
}

/** Каталог с ленивой подгрузкой страниц (ТЗ 4.1.1 «а») */
export function useCatalogPages(): CatalogPages {
  const [tracks, setTracks] = useState<CatalogTrack[]>([]);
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
    fetchTrackPage(cursorRef.current)
      .then((page) => {
        cursorRef.current = page.cursor;
        setTracks((prev) => [...prev, ...page.tracks]);
        setHasMore(page.hasMore);
      })
      .catch(() => setError(ru.detail.loadError))
      .finally(() => {
        busyRef.current = false;
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadMore();
  }, [loadMore]);

  return { tracks, loading, hasMore, error, loadMore, retry: loadMore };
}
