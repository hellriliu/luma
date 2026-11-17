import type { PlayerTrack } from './player';

export type CollectionKind = 'album' | 'playlist';

/** Системная роль плейлиста: избранное или «Luma под вас» */
export type CollectionSpecial = 'favorites' | 'recommended' | null;

/** Альбом или плейлист в медиатеке пользователя */
export interface LibraryCollection {
  id: string;
  name: string;
  kind: CollectionKind;
  special: CollectionSpecial;
  trackIds: string[];
}

export interface LibraryData {
  tracks: PlayerTrack[];
  collections: LibraryCollection[];
}
