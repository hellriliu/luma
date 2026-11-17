import type { PlayerTrack } from './player';

/** Трек каталога с аудиохарактеристиками (для страницы трека и аналитики) */
export interface CatalogTrack extends PlayerTrack {
  bpm: number;
  energy: number;        // 0..1
  danceability: number;  // 0..1
  acousticness: number;  // 0..1
  playsCount: number;
}

export interface ArtistItem {
  id: string;
  name: string;
  bio: string;
  imageUrl: string;
}

export interface AlbumItem {
  id: string;
  title: string;
  artistId: string;
  year: number;
  coverUrl: string;
}
