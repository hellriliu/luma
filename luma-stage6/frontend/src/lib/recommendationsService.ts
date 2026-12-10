import { doc, getDoc } from 'firebase/firestore';
import { getFirebase } from './firebase';
import { stringArray } from './firestoreMappers';

/**
 * Последний сохранённый аналитикой список рекомендаций (recommendations/{uid}).
 * Читается напрямую из Firestore — страница показывается сразу, пока сервер пересчитывает.
 */
export async function fetchStoredRecommendations(uid: string): Promise<string[] | null> {
  const snapshot = await getDoc(doc(getFirebase().db, 'recommendations', uid));
  return snapshot.exists() ? stringArray(snapshot.data()['trackIds']) : null;
}
