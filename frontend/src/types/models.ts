import type { Timestamp } from 'firebase/firestore';

/** Роли пользователей (ролевая модель user/admin) */
export type UserRole = 'user' | 'admin';

/** Профиль вкуса, рассчитывается аналитическим модулем (FastAPI) */
export interface UserProfile {
  genres: Record<string, number>; // доля жанра, сумма ≈ 1
  avgBpm: number;
  avgEnergy: number;
  avgDanceability: number;
  avgAcousticness: number;
}

export interface UserDoc {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isBlocked: boolean;
  createdAt: Timestamp;
  consentAt: Timestamp;          // согласие на обработку ПДн (152-ФЗ)
  favoriteGenre: string | null;  // онбординг, холодный старт
  clusterId: number | null;      // пишет только бэкенд
  profile: UserProfile | null;   // пишет только бэкенд
}

export interface ArtistDoc {
  id: string;
  name: string;
  bio: string;
  imageUrl: string;
  searchKeywords: string[];
}

export interface AlbumDoc {
  id: string;
  title: string;
  artistId: string;
  year: number;
  coverUrl: string;
  searchKeywords: string[];
}

export interface TrackDoc {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  albumId: string;
  albumTitle: string;
  genre: string;
  durationSec: number;
  audioUrl: string;
  coverUrl: string;
  bpm: number;
  energy: number;           // 0..1
  danceability: number;     // 0..1
  acousticness: number;     // 0..1
  clusterId: number | null;
  playsCount: number;       // обновляет бэкенд
  searchKeywords: string[];
  createdAt: Timestamp;
}

export interface PlaylistDoc {
  id: string;               // для избранного: `fav_{uid}`
  ownerId: string;
  name: string;
  trackIds: string[];
  isSystem: boolean;        // true только у «Любимые треки»
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ListenDoc {
  id: string;               // UUID, задаётся клиентом (идемпотентность)
  userId: string;
  trackId: string;
  startedAt: Timestamp;
  listenedSec: number;
  completionPercent: number; // 0..100
  isRepeat: boolean;
  skipped: boolean;
}

export interface RecommendationsDoc {
  userId: string;
  trackIds: string[];
  generatedAt: Timestamp;
}

export interface ClientErrorDoc {
  userId: string;
  message: string;
  route: string;
  createdAt: Timestamp;
}
