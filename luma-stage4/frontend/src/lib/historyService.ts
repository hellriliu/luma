import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { ListenItem } from '@/types/history';
import { getFirebase } from './firebase';
import { readNumber, readString } from './firestoreMappers';

export const HISTORY_PAGE_SIZE = 30;

type Cursor = QueryDocumentSnapshot<DocumentData>;

export interface ListenPage {
  items: ListenItem[];
  cursor: Cursor | null;
  hasMore: boolean;
}

/** Страница истории прослушиваний пользователя (индекс userId + startedAt) */
export async function fetchListenPage(uid: string, cursor: Cursor | null): Promise<ListenPage> {
  const { db } = getFirebase();
  const base = [where('userId', '==', uid), orderBy('startedAt', 'desc')] as const;
  const request =
    cursor === null
      ? query(collection(db, 'listens'), ...base, limit(HISTORY_PAGE_SIZE))
      : query(collection(db, 'listens'), ...base, startAfter(cursor), limit(HISTORY_PAGE_SIZE));
  const snapshot = await getDocs(request);

  const items: ListenItem[] = snapshot.docs.map((d) => {
    const data = d.data();
    const startedAt: unknown = data['startedAt'];
    return {
      id: d.id,
      trackId: readString(data['trackId']),
      startedAtMs: startedAt instanceof Timestamp ? startedAt.toMillis() : 0,
      listenedSec: readNumber(data['listenedSec']),
      completionPercent: readNumber(data['completionPercent']),
      isRepeat: data['isRepeat'] === true,
      skipped: data['skipped'] === true,
    };
  });

  return {
    items,
    cursor: snapshot.docs[snapshot.docs.length - 1] ?? null,
    hasMore: snapshot.docs.length === HISTORY_PAGE_SIZE,
  };
}
