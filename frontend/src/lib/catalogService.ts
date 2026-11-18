import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';
import { getFirebase } from './firebase';
import { mapAlbum, mapArtist, mapTrack, stringSet } from './firestoreMappers';
import { matchesKeywords, pickSearchKey, searchTokens } from './searchKeywords';

export const CATALOG_PAGE_SIZE = 20;
const SEARCH_LIMIT = 50;
const LIST_LIMIT = 200;

type Cursor = QueryDocumentSnapshot<DocumentData>;

export interface TrackPage {
  tracks: CatalogTrack[];
  cursor: Cursor | null;
  hasMore: boolean;
}

/** Страница каталога (ленивая подгрузка по курсору) */
export async function fetchTrackPage(cursor: Cursor | null): Promise<TrackPage> {
  const { db } = getFirebase();
  const base = collection(db, 'tracks');
  const request =
    cursor === null
      ? query(base, orderBy('title'), limit(CATALOG_PAGE_SIZE))
      : query(base, orderBy('title'), startAfter(cursor), limit(CATALOG_PAGE_SIZE));
  const snapshot = await getDocs(request);
  return {
    tracks: snapshot.docs.map((d) => mapTrack(d.id, d.data())),
    cursor: snapshot.docs[snapshot.docs.length - 1] ?? null,
    hasMore: snapshot.docs.length === CATALOG_PAGE_SIZE,
  };
}

export async function fetchTrack(id: string): Promise<CatalogTrack | null> {
  const snapshot = await getDoc(doc(getFirebase().db, 'tracks', id));
  return snapshot.exists() ? mapTrack(snapshot.id, snapshot.data()) : null;
}

export async function fetchArtist(id: string): Promise<ArtistItem | null> {
  const snapshot = await getDoc(doc(getFirebase().db, 'artists', id));
  return snapshot.exists() ? mapArtist(snapshot.id, snapshot.data()) : null;
}

export async function fetchAlbum(id: string): Promise<AlbumItem | null> {
  const snapshot = await getDoc(doc(getFirebase().db, 'albums', id));
  return snapshot.exists() ? mapAlbum(snapshot.id, snapshot.data()) : null;
}

export async function fetchTracksByArtist(artistId: string): Promise<CatalogTrack[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(
    query(collection(db, 'tracks'), where('artistId', '==', artistId), orderBy('title'), limit(LIST_LIMIT)),
  );
  return snapshot.docs.map((d) => mapTrack(d.id, d.data()));
}

export async function fetchAlbumsByArtist(artistId: string): Promise<AlbumItem[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(query(collection(db, 'albums'), where('artistId', '==', artistId), limit(LIST_LIMIT)));
  return snapshot.docs.map((d) => mapAlbum(d.id, d.data())).sort((a, b) => b.year - a.year);
}

export async function fetchTracksByAlbum(albumId: string): Promise<CatalogTrack[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(
    query(collection(db, 'tracks'), where('albumId', '==', albumId), orderBy('title'), limit(LIST_LIMIT)),
  );
  return snapshot.docs.map((d) => mapTrack(d.id, d.data()));
}

export interface SearchResults {
  tracks: CatalogTrack[];
  artists: ArtistItem[];
  albums: AlbumItem[];
}

/**
 * Поиск по названию, исполнителю, альбому и жанру. Firestore ищет по одному слову
 * (array-contains), остальные слова запроса проверяются по searchKeywords документа.
 */
export async function searchCatalog(rawQuery: string): Promise<SearchResults> {
  const tokens = searchTokens(rawQuery);
  const key = pickSearchKey(tokens);
  if (key === null) return { tracks: [], artists: [], albums: [] };

  const { db } = getFirebase();
  const run = (name: string, orderField: string) =>
    getDocs(
      query(collection(db, name), where('searchKeywords', 'array-contains', key), orderBy(orderField), limit(SEARCH_LIMIT)),
    );

  const [tracks, artists, albums] = await Promise.all([
    run('tracks', 'title'),
    run('artists', 'name'),
    run('albums', 'title'),
  ]);

  const keep = (d: QueryDocumentSnapshot<DocumentData>): boolean =>
    matchesKeywords(stringSet(d.data()['searchKeywords']), tokens);

  return {
    tracks: tracks.docs.filter(keep).map((d) => mapTrack(d.id, d.data())),
    artists: artists.docs.filter(keep).map((d) => mapArtist(d.id, d.data())),
    albums: albums.docs.filter(keep).map((d) => mapAlbum(d.id, d.data())),
  };
}

/** Лимит значений в запросе `in` */
const IN_QUERY_LIMIT = 30;

export interface TracksByIds {
  tracks: CatalogTrack[];
  /** id, которых нет в каталоге (трек удалён) */
  missing: string[];
}

/** Загрузка треков по списку id пачками (для плейлистов и истории) */
export async function fetchTracksByIds(ids: readonly string[]): Promise<TracksByIds> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return { tracks: [], missing: [] };

  const { db } = getFirebase();
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += IN_QUERY_LIMIT) {
    chunks.push(unique.slice(i, i + IN_QUERY_LIMIT));
  }
  const snapshots = await Promise.all(
    chunks.map((chunk) => getDocs(query(collection(db, 'tracks'), where(documentId(), 'in', chunk)))),
  );
  const tracks = snapshots.flatMap((snapshot) => snapshot.docs.map((d) => mapTrack(d.id, d.data())));
  const found = new Set(tracks.map((t) => t.id));
  return { tracks, missing: unique.filter((id) => !found.has(id)) };
}
