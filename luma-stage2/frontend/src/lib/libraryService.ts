import type { LibraryData } from '@/types/library';
import { buildDemoLibrary } from './demoData';

/**
 * Загрузка медиатеки. Этап 2: демо-данные (NEXT_PUBLIC_USE_DEMO_DATA=true).
 * Этап 3/4: здесь появится чтение из Firestore (tracks, playlists).
 */
export async function fetchLibrary(): Promise<LibraryData> {
  if (process.env.NEXT_PUBLIC_USE_DEMO_DATA === 'true') {
    return buildDemoLibrary();
  }
  return { tracks: [], collections: [] };
}
