import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Query,
  type QuerySnapshot,
} from 'firebase/firestore';
import type { LibraryCollection } from '@/types/library';
import { getFirebase } from './firebase';
import { readString, stringArray } from './firestoreMappers';

export const FAVORITES_NAME = 'Любимые треки';

/** id системного плейлиста избранного — этого требуют Security Rules */
export const favoritesId = (uid: string): string => `fav_${uid}`;

/** Плейлисты пользователя, свежие сверху (индекс ownerId + updatedAt) */
export function playlistsQuery(uid: string): Query<DocumentData> {
  const { db } = getFirebase();
  return query(collection(db, 'playlists'), where('ownerId', '==', uid), orderBy('updatedAt', 'desc'));
}

/** Документы → коллекции медиатеки; избранное всегда первым */
export function mapPlaylists(snapshot: QuerySnapshot<DocumentData>): LibraryCollection[] {
  const all: LibraryCollection[] = snapshot.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: readString(data['name']),
      kind: 'playlist',
      special: data['isSystem'] === true ? 'favorites' : null,
      trackIds: stringArray(data['trackIds']),
    };
  });
  return [...all.filter((c) => c.special === 'favorites'), ...all.filter((c) => c.special === null)];
}

/** Идентификатор нового плейлиста (генерируется на клиенте — нужен для оптимистичного добавления) */
export function newPlaylistId(): string {
  return doc(collection(getFirebase().db, 'playlists')).id;
}

export async function createPlaylistDoc(uid: string, id: string, name: string): Promise<void> {
  await setDoc(doc(getFirebase().db, 'playlists', id), {
    ownerId: uid,
    name,
    trackIds: [],
    isSystem: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Создаётся один раз при первом входе (разрешено правилами только с id fav_{uid}) */
export async function ensureFavorites(uid: string): Promise<void> {
  await setDoc(doc(getFirebase().db, 'playlists', favoritesId(uid)), {
    ownerId: uid,
    name: FAVORITES_NAME,
    trackIds: [],
    isSystem: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function renamePlaylistDoc(id: string, name: string): Promise<void> {
  await updateDoc(doc(getFirebase().db, 'playlists', id), { name, updatedAt: serverTimestamp() });
}

export async function deletePlaylistDoc(id: string): Promise<void> {
  await deleteDoc(doc(getFirebase().db, 'playlists', id));
}

/** arrayUnion/arrayRemove безопасны при одновременных изменениях с нескольких устройств */
export async function setTrackInPlaylist(playlistId: string, trackId: string, present: boolean): Promise<void> {
  await updateDoc(doc(getFirebase().db, 'playlists', playlistId), {
    trackIds: present ? arrayUnion(trackId) : arrayRemove(trackId),
    updatedAt: serverTimestamp(),
  });
}
