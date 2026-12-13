import { genreLabel } from './genres';
import { buildKeywords } from './searchKeywords';

/** Чистые функции админ-панели (без Firebase) — отдельно, чтобы их можно было тестировать. */

export const MAX_AUDIO_BYTES = 30 * 1024 * 1024; // как в Storage Rules
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const UNKNOWN_ARTIST = 'Неизвестный исполнитель'; // фолбэк из исходника luma.py

/** Сравнение имён без учёта регистра и лишних пробелов */
export const normalizeName = (value: string): string => value.trim().replace(/\s+/g, ' ').toLowerCase();

/** Поиск по имени (исполнитель, альбом) без учёта регистра */
export function findByName<T>(items: readonly T[], name: string, getName: (item: T) => string): T | undefined {
  const target = normalizeName(name);
  if (target === '') return undefined;
  return items.find((item) => normalizeName(getName(item)) === target);
}

/** «Название файла.mp3» → «Название файла» (фолбэк названия, как в исходнике) */
export function titleFromFileName(fileName: string): string {
  return fileName.replace(/\.[^./\\]+$/, '').replace(/[_]+/g, ' ').trim();
}

/** Безопасное имя файла для Storage: латиница, цифры, дефис; расширение сохраняется */
export function safeFileName(id: string, originalName: string): string {
  const match = /\.([A-Za-z0-9]{1,5})$/.exec(originalName);
  const ext = match?.[1]?.toLowerCase() ?? 'bin';
  return `${id}-${Date.now()}.${ext}`;
}

/** Ссылка на файл в нашем Firebase Storage (только такие файлы удаляем вместе с записью) */
export function isStorageUrl(url: string): boolean {
  return url.startsWith('https://firebasestorage.googleapis.com/') || url.startsWith('gs://');
}

export interface TrackKeywordFields {
  title: string;
  artistName: string;
  albumTitle: string;
  genre: string;
}

/** Поисковые ключи трека: название, исполнитель, альбом, жанр (в т.ч. русское название жанра) */
export function trackKeywords(fields: TrackKeywordFields): string[] {
  return buildKeywords([fields.title, fields.artistName, fields.albumTitle, fields.genre, genreLabel(fields.genre)]);
}

/** Поисковые ключи альбома включают имя исполнителя: запрос «Luna» найдёт его альбомы */
export function albumKeywords(title: string, artistName: string): string[] {
  return buildKeywords([title, artistName]);
}

export function artistKeywords(name: string): string[] {
  return buildKeywords([name]);
}

/** Проверка выбранного файла до загрузки; null — файл подходит */
export function validateFile(file: File, kind: 'audio' | 'image'): 'type' | 'size' | null {
  if (kind === 'audio') {
    const isMp3 = file.type === 'audio/mpeg' || file.type === 'audio/mp3' || /\.mp3$/i.test(file.name);
    if (!isMp3) return 'type';
    return file.size < MAX_AUDIO_BYTES ? null : 'size';
  }
  if (!file.type.startsWith('image/')) return 'type';
  return file.size < MAX_IMAGE_BYTES ? null : 'size';
}
