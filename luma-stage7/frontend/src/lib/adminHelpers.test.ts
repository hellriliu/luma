import { describe, expect, it } from 'vitest';
import {
  albumKeywords,
  findByName,
  isStorageUrl,
  normalizeName,
  safeFileName,
  titleFromFileName,
  trackKeywords,
  validateFile,
} from './adminHelpers';

const file = (name: string, type: string, size = 1000): File => new File([new Uint8Array(size)], name, { type });

describe('adminHelpers', () => {
  it('нормализует имена', () => {
    expect(normalizeName('  Luna   DRIFT ')).toBe('luna drift');
  });

  it('ищет по имени без учёта регистра', () => {
    const artists = [{ name: 'Luna Drift' }, { name: 'Nova Pulse' }];
    expect(findByName(artists, ' luna drift', (a) => a.name)?.name).toBe('Luna Drift');
    expect(findByName(artists, 'неизвестный', (a) => a.name)).toBeUndefined();
    expect(findByName(artists, '   ', (a) => a.name)).toBeUndefined();
  });

  it('название из имени файла', () => {
    expect(titleFromFileName('Тихая_вода.mp3')).toBe('Тихая вода');
    expect(titleFromFileName('track.v2.final.mp3')).toBe('track.v2.final');
  });

  it('безопасное имя файла сохраняет расширение', () => {
    expect(safeFileName('abc', 'Мой трек.MP3')).toMatch(/^abc-\d+\.mp3$/);
    expect(safeFileName('abc', 'noext')).toMatch(/^abc-\d+\.bin$/);
  });

  it('распознаёт ссылки Firebase Storage', () => {
    expect(isStorageUrl('https://firebasestorage.googleapis.com/v0/b/x/o/a')).toBe(true);
    expect(isStorageUrl('gs://bucket/a.mp3')).toBe(true);
    expect(isStorageUrl('https://example.com/a.mp3')).toBe(false);
    expect(isStorageUrl('demo:261,329:24')).toBe(false);
  });

  it('ключи трека включают русское название жанра', () => {
    const keys = trackKeywords({ title: 'Дымка', artistName: 'Luna Drift', albumTitle: 'Ночной эфир', genre: 'ambient' });
    expect(keys).toContain('эмбиент'.slice(0, 4));
    expect(keys).toContain('lun');
    expect(keys).toContain('дым');
  });

  it('ключи альбома включают исполнителя', () => {
    expect(albumKeywords('Над облаками', 'Luna Drift')).toContain('luna');
  });

  it('проверяет файлы по типу и размеру', () => {
    expect(validateFile(file('a.mp3', 'audio/mpeg'), 'audio')).toBeNull();
    expect(validateFile(file('a.mp3', ''), 'audio')).toBeNull();
    expect(validateFile(file('a.wav', 'audio/wav'), 'audio')).toBe('type');
    expect(validateFile(file('a.mp3', 'audio/mpeg', 31 * 1024 * 1024), 'audio')).toBe('size');
    expect(validateFile(file('c.png', 'image/png'), 'image')).toBeNull();
    expect(validateFile(file('c.pdf', 'application/pdf'), 'image')).toBe('type');
    expect(validateFile(file('c.png', 'image/png', 6 * 1024 * 1024), 'image')).toBe('size');
  });
});
