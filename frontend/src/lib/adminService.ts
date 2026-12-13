import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type WriteBatch,
} from 'firebase/firestore';
import type { AdminUser, ErrorRecord } from '@/types/admin';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';
import type { UserRole } from '@/types/models';
import {
  albumKeywords,
  artistKeywords,
  findByName,
  safeFileName,
  trackKeywords,
} from './adminHelpers';
import { getFirebase } from './firebase';
import { mapAlbum, mapArtist, mapTrack, mapUser, readNumber, readString } from './firestoreMappers';
import { deleteStorageFile, uploadFile } from './storageService';

/** Администрирование: все записи разрешены только роли admin (Security Rules проверяют это на сервере). */

const LIST_LIMIT = 500;
const BATCH_LIMIT = 400; // лимит Firestore — 500 операций в пакете

export type AdminErrorCode = 'artist-has-content' | 'album-has-tracks';

export class AdminError extends Error {
  readonly code: AdminErrorCode;

  constructor(code: AdminErrorCode) {
    super(code);
    this.name = 'AdminError';
    this.code = code;
  }
}

export const newDocId = (name: 'tracks' | 'artists' | 'albums'): string => doc(collection(getFirebase().db, name)).id;

async function commitInBatches(operations: Array<(batch: WriteBatch) => void>): Promise<void> {
  const { db } = getFirebase();
  for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    operations.slice(i, i + BATCH_LIMIT).forEach((operation) => operation(batch));
    await batch.commit();
  }
}

// ---------- списки ----------
export async function listTracks(): Promise<CatalogTrack[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(query(collection(db, 'tracks'), orderBy('title'), limit(LIST_LIMIT)));
  return snapshot.docs.map((d) => mapTrack(d.id, d.data()));
}

export async function listArtists(): Promise<ArtistItem[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(query(collection(db, 'artists'), orderBy('name'), limit(LIST_LIMIT)));
  return snapshot.docs.map((d) => mapArtist(d.id, d.data()));
}

export async function listAlbums(): Promise<AlbumItem[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(query(collection(db, 'albums'), orderBy('title'), limit(LIST_LIMIT)));
  return snapshot.docs.map((d) => mapAlbum(d.id, d.data()));
}

// ---------- исполнители ----------
export interface ArtistInput {
  name: string;
  bio: string;
  imageUrl: string;
}

/**
 * Создание/изменение исполнителя. id для нового задаётся заранее (newDocId) — он нужен
 * для имени загружаемой картинки. При переименовании обновляются копии имени в треках
 * и ключи поиска альбомов.
 */
export async function saveArtist(id: string, input: ArtistInput, previousName?: string): Promise<void> {
  const { db } = getFirebase();
  const name = input.name.trim();
  const data = { name, bio: input.bio.trim(), imageUrl: input.imageUrl.trim(), searchKeywords: artistKeywords(name) };

  if (previousName === undefined) {
    await setDoc(doc(db, 'artists', id), data);
    return;
  }
  await updateDoc(doc(db, 'artists', id), data);
  if (previousName.trim() === name) return;

  const [tracks, albums] = await Promise.all([
    getDocs(query(collection(db, 'tracks'), where('artistId', '==', id))),
    getDocs(query(collection(db, 'albums'), where('artistId', '==', id))),
  ]);
  const operations: Array<(batch: WriteBatch) => void> = [];
  for (const d of tracks.docs) {
    const track = mapTrack(d.id, d.data());
    operations.push((batch) =>
      batch.update(d.ref, { artistName: name, searchKeywords: trackKeywords({ ...track, artistName: name }) }),
    );
  }
  for (const d of albums.docs) {
    const album = mapAlbum(d.id, d.data());
    operations.push((batch) => batch.update(d.ref, { searchKeywords: albumKeywords(album.title, name) }));
  }
  await commitInBatches(operations);
}

export async function deleteArtist(artist: ArtistItem): Promise<void> {
  const { db } = getFirebase();
  const [tracks, albums] = await Promise.all([
    getDocs(query(collection(db, 'tracks'), where('artistId', '==', artist.id), limit(1))),
    getDocs(query(collection(db, 'albums'), where('artistId', '==', artist.id), limit(1))),
  ]);
  if (!tracks.empty || !albums.empty) throw new AdminError('artist-has-content');
  await deleteDoc(doc(db, 'artists', artist.id));
  await deleteStorageFile(artist.imageUrl);
}

// ---------- альбомы ----------
export interface AlbumInput {
  title: string;
  artistId: string;
  artistName: string;
  year: number;
  coverUrl: string;
}

/** previousTitle задан при редактировании: если название изменилось, обновляются треки альбома */
export async function saveAlbum(id: string, input: AlbumInput, previousTitle?: string): Promise<void> {
  const { db } = getFirebase();
  const title = input.title.trim();
  const data = {
    title,
    artistId: input.artistId,
    year: input.year,
    coverUrl: input.coverUrl.trim(),
    searchKeywords: albumKeywords(title, input.artistName),
  };

  if (previousTitle === undefined) {
    await setDoc(doc(db, 'albums', id), data);
    return;
  }
  await updateDoc(doc(db, 'albums', id), data);
  if (previousTitle.trim() === title) return;

  const tracks = await getDocs(query(collection(db, 'tracks'), where('albumId', '==', id)));
  await commitInBatches(
    tracks.docs.map((d) => {
      const track = mapTrack(d.id, d.data());
      return (batch: WriteBatch) =>
        batch.update(d.ref, { albumTitle: title, searchKeywords: trackKeywords({ ...track, albumTitle: title }) });
    }),
  );
}

export async function deleteAlbum(album: AlbumItem): Promise<void> {
  const { db } = getFirebase();
  const tracks = await getDocs(query(collection(db, 'tracks'), where('albumId', '==', album.id), limit(1)));
  if (!tracks.empty) throw new AdminError('album-has-tracks');
  await deleteDoc(doc(db, 'albums', album.id));
  await deleteStorageFile(album.coverUrl);
}

/** Загрузка обложки исполнителя/альбома; возвращает ссылку */
export function uploadCover(
  kind: 'artists' | 'albums' | 'tracks',
  id: string,
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<string> {
  return uploadFile(`covers/${kind}/${safeFileName(id, file.name)}`, file, file.type, onProgress);
}

// ---------- треки ----------
export interface TrackInput {
  title: string;
  artistName: string;
  albumTitle: string;
  genre: string;
  durationSec: number;
  bpm: number;
  energy: number;
  danceability: number;
  acousticness: number;
  audioUrl: string;
  coverUrl: string;
}

export interface SaveTrackParams {
  /** id существующего трека; null — создать новый */
  id: string | null;
  input: TrackInput;
  /** Текущие списки — исполнитель и альбом подбираются по имени, недостающие создаются */
  artists: readonly ArtistItem[];
  albums: readonly AlbumItem[];
  audioFile: File | null;
  coverFile: File | null;
  previous?: CatalogTrack;
  onProgress?: (fraction: number) => void;
}

async function resolveArtist(name: string, artists: readonly ArtistItem[]): Promise<{ id: string; name: string }> {
  const found = findByName(artists, name, (a) => a.name);
  if (found) return { id: found.id, name: found.name };
  const id = newDocId('artists');
  await saveArtist(id, { name, bio: '', imageUrl: '' });
  return { id, name: name.trim() };
}

async function resolveAlbum(
  title: string,
  artist: { id: string; name: string },
  albums: readonly AlbumItem[],
): Promise<{ id: string; title: string }> {
  const found = findByName(
    albums.filter((a) => a.artistId === artist.id),
    title,
    (a) => a.title,
  );
  if (found) return { id: found.id, title: found.title };
  const id = newDocId('albums');
  await saveAlbum(id, { title, artistId: artist.id, artistName: artist.name, year: 0, coverUrl: '' });
  return { id, title: title.trim() };
}

/**
 * Сохранение трека: подбор/создание исполнителя и альбома, загрузка аудио и обложки в Storage,
 * запись документа с поисковыми ключами. Если запись не удалась, загруженные файлы удаляются;
 * после успешной замены файлов старые удаляются.
 */
export async function saveTrack(params: SaveTrackParams): Promise<string> {
  const { db } = getFirebase();
  const { input, audioFile, coverFile, previous } = params;
  const trackId = params.id ?? newDocId('tracks');

  const artist = await resolveArtist(input.artistName, params.artists);
  const album = input.albumTitle.trim() ? await resolveAlbum(input.albumTitle, artist, params.albums) : null;

  const uploads = (audioFile ? 1 : 0) + (coverFile ? 1 : 0);
  const fractions = [0, 0];
  const report = (index: 0 | 1, fraction: number): void => {
    fractions[index] = fraction;
    if (uploads > 0) params.onProgress?.(((fractions[0] ?? 0) + (fractions[1] ?? 0)) / uploads);
  };

  const uploaded: string[] = [];
  let audioUrl = input.audioUrl.trim();
  let coverUrl = input.coverUrl.trim();
  try {
    if (audioFile) {
      audioUrl = await uploadFile(
        `audio/${trackId}/${safeFileName(trackId, audioFile.name)}`,
        audioFile,
        'audio/mpeg',
        (f) => report(0, f),
      );
      uploaded.push(audioUrl);
    }
    if (coverFile) {
      coverUrl = await uploadCover('tracks', trackId, coverFile, (f) => report(1, f));
      uploaded.push(coverUrl);
    }

    const fields = {
      title: input.title.trim(),
      artistId: artist.id,
      artistName: artist.name,
      albumId: album?.id ?? '',
      albumTitle: album?.title ?? '',
      genre: input.genre,
      durationSec: input.durationSec,
      audioUrl,
      coverUrl,
      bpm: input.bpm,
      energy: input.energy,
      danceability: input.danceability,
      acousticness: input.acousticness,
      searchKeywords: trackKeywords({
        title: input.title,
        artistName: artist.name,
        albumTitle: album?.title ?? '',
        genre: input.genre,
      }),
    };

    if (params.id === null) {
      await setDoc(doc(db, 'tracks', trackId), {
        ...fields,
        clusterId: null,
        playsCount: 0, // дальше поле ведёт аналитический модуль
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'tracks', trackId), fields);
    }
  } catch (error) {
    await Promise.all(uploaded.map((url) => deleteStorageFile(url)));
    throw error;
  }

  if (previous) {
    if (audioFile && previous.audioUrl !== audioUrl) await deleteStorageFile(previous.audioUrl);
    if (coverFile && previous.coverUrl !== coverUrl) await deleteStorageFile(previous.coverUrl);
  }
  return trackId;
}

export async function deleteTrack(track: CatalogTrack): Promise<void> {
  await deleteDoc(doc(getFirebase().db, 'tracks', track.id));
  await Promise.all([deleteStorageFile(track.audioUrl), deleteStorageFile(track.coverUrl)]);
}

// ---------- пользователи ----------
export async function listUsers(): Promise<AdminUser[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(LIST_LIMIT)));
  return snapshot.docs.map((d) => {
    const data = d.data();
    const user = mapUser(d.id, data);
    const created: unknown = data['createdAt'];
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      isBlocked: user.isBlocked,
      createdAtMs: created instanceof Timestamp ? created.toMillis() : 0,
    };
  });
}

/** Админ меняет только role и isBlocked и не у себя (Security Rules) */
export async function setUserBlocked(uid: string, blocked: boolean): Promise<void> {
  await updateDoc(doc(getFirebase().db, 'users', uid), { isBlocked: blocked });
}

export async function setUserRole(uid: string, role: UserRole): Promise<void> {
  await updateDoc(doc(getFirebase().db, 'users', uid), { role });
}

// ---------- мониторинг ----------
export async function listRecentErrors(count = 50): Promise<ErrorRecord[]> {
  const { db } = getFirebase();
  const snapshot = await getDocs(query(collection(db, 'errors'), orderBy('createdAt', 'desc'), limit(count)));
  return snapshot.docs.map((d) => {
    const data = d.data();
    const created: unknown = data['createdAt'];
    return {
      id: d.id,
      userId: readString(data['userId']),
      message: readString(data['message']),
      route: readString(data['route']),
      createdAtMs: created instanceof Timestamp ? created.toMillis() : readNumber(created),
    };
  });
}
