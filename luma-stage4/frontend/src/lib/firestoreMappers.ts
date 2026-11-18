import type { DocumentData } from 'firebase/firestore';
import type { AlbumItem, ArtistItem, CatalogTrack } from '@/types/catalog';
import type { AuthUser } from '@/types/auth';
import type { UserRole } from '@/types/models';

// Данные Firestore приходят как any — приводим к безопасным типам явно
const str = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback);
const num = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

export function mapTrack(id: string, data: DocumentData): CatalogTrack {
  return {
    id,
    title: str(data['title']),
    artistId: str(data['artistId']),
    artistName: str(data['artistName']),
    albumId: str(data['albumId']),
    albumTitle: str(data['albumTitle']),
    genre: str(data['genre']),
    durationSec: num(data['durationSec']),
    audioUrl: str(data['audioUrl']),
    coverUrl: str(data['coverUrl']),
    bpm: num(data['bpm']),
    energy: num(data['energy']),
    danceability: num(data['danceability']),
    acousticness: num(data['acousticness']),
    playsCount: num(data['playsCount']),
  };
}

export function mapArtist(id: string, data: DocumentData): ArtistItem {
  return { id, name: str(data['name']), bio: str(data['bio']), imageUrl: str(data['imageUrl']) };
}

export function mapAlbum(id: string, data: DocumentData): AlbumItem {
  return {
    id,
    title: str(data['title']),
    artistId: str(data['artistId']),
    year: num(data['year']),
    coverUrl: str(data['coverUrl']),
  };
}

export function mapUser(uid: string, data: DocumentData): AuthUser {
  const role: UserRole = data['role'] === 'admin' ? 'admin' : 'user';
  const genre = data['favoriteGenre'];
  return {
    uid,
    email: str(data['email']),
    displayName: str(data['displayName']),
    role,
    isBlocked: data['isBlocked'] === true,
    favoriteGenre: typeof genre === 'string' ? genre : null,
  };
}

/** Массив строк из поля Firestore */
export function stringSet(value: unknown): Set<string> {
  return new Set(Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
}

/** Массив строк из поля Firestore (остальные элементы отбрасываются) */
export function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

export { str as readString, num as readNumber };
