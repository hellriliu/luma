import { titleFromFileName, UNKNOWN_ARTIST } from './adminHelpers';

export interface AudioTags {
  title: string;
  artist: string;
  album: string;
  durationSec: number | null;
  bpm: number | null;
  /** true — теги прочитаны; false — подставлены значения по умолчанию */
  fromTags: boolean;
}

const clean = (value: string | undefined): string => (value ?? '').trim();

/**
 * Чтение ID3-тегов MP3 в браузере (аналог mutagen из исходника): название, исполнитель,
 * альбом, длительность и BPM. Если тегов нет, берутся запасные значения исходника:
 * название — имя файла, исполнитель — «Неизвестный исполнитель».
 * Библиотека подгружается только при выборе файла (не раздувает основной бандл).
 */
export async function readAudioTags(file: File): Promise<AudioTags> {
  const fallback: AudioTags = {
    title: titleFromFileName(file.name),
    artist: UNKNOWN_ARTIST,
    album: '',
    durationSec: null,
    bpm: null,
    fromTags: false,
  };
  try {
    const { parseBlob } = await import('music-metadata');
    const meta = await parseBlob(file, { duration: true });
    const duration = meta.format.duration;
    const bpm = meta.common.bpm;
    return {
      title: clean(meta.common.title) || fallback.title,
      artist: clean(meta.common.artist) || clean(meta.common.albumartist) || fallback.artist,
      album: clean(meta.common.album),
      durationSec: typeof duration === 'number' && Number.isFinite(duration) ? Math.round(duration) : null,
      bpm: typeof bpm === 'number' && Number.isFinite(bpm) ? Math.round(bpm) : null,
      fromTags: true,
    };
  } catch {
    return fallback;
  }
}
