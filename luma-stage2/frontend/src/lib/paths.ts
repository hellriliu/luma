import type { LibraryCollection } from '@/types/library';

/** Маршрут страницы альбома/плейлиста/избранного */
export function collectionPath(collection: LibraryCollection): string {
  if (collection.special === 'favorites') return '/favorites';
  if (collection.kind === 'album') return `/album/${collection.id}`;
  return `/playlist/${collection.id}`;
}
