import type { LibraryData } from '@/types/library';

/**
 * Медиатека пользователя. Этап 3: только системный плейлист «Любимые треки»
 * в памяти (сбрасывается при перезагрузке). Этап 4: чтение/запись playlists в Firestore.
 */
export async function fetchLibrary(uid: string): Promise<LibraryData> {
  return {
    tracks: [],
    collections: [
      { id: `fav_${uid}`, name: 'Любимые треки', kind: 'playlist', special: 'favorites', trackIds: [] },
    ],
  };
}
