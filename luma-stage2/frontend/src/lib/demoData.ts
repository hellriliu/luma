import type { LibraryCollection, LibraryData } from '@/types/library';
import type { PlayerTrack } from '@/types/player';

/**
 * ВРЕМЕННЫЕ демо-данные Этапа 2: чтобы проверить плеер без Firebase,
 * аудио синтезируется в браузере (WAV с аккордом). На Этапе 3 заменяется Firestore.
 */

const SAMPLE_RATE = 8000;

function writeString(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/** Синтез WAV (8 бит, моно): аккорд из нескольких частот с плавным началом/концом */
function makeToneUrl(frequencies: readonly number[], seconds: number): string {
  const samples = seconds * SAMPLE_RATE;
  const buffer = new ArrayBuffer(44 + samples);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // моно
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples, true);

  const fade = SAMPLE_RATE * 0.05;
  for (let i = 0; i < samples; i += 1) {
    const t = i / SAMPLE_RATE;
    let sum = 0;
    for (const f of frequencies) sum += Math.sin(2 * Math.PI * f * t);
    const envelope = Math.min(1, i / fade, (samples - i) / fade);
    view.setUint8(44 + i, Math.round(128 + (sum / frequencies.length) * envelope * 40));
  }
  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

const DEMO_SPECS: ReadonlyArray<{ title: string; genre: string; freqs: number[]; seconds: number }> = [
  { title: 'Демо-трек 1', genre: 'ambient', freqs: [261.63, 329.63], seconds: 24 },
  { title: 'Демо-трек 2', genre: 'ambient', freqs: [293.66, 369.99], seconds: 30 },
  { title: 'Демо-трек 3', genre: 'pop', freqs: [329.63, 415.3], seconds: 28 },
  { title: 'Демо-трек 4', genre: 'pop', freqs: [349.23, 440], seconds: 36 },
  { title: 'Демо-трек 5', genre: 'rock', freqs: [196, 246.94], seconds: 26 },
  { title: 'Демо-трек 6', genre: 'rock', freqs: [220, 277.18], seconds: 32 },
];

let cachedTracks: PlayerTrack[] | null = null;

function getDemoTracks(): PlayerTrack[] {
  if (cachedTracks === null) {
    cachedTracks = DEMO_SPECS.map((spec, i) => ({
      id: `demo-${i + 1}`,
      title: spec.title,
      artistName: 'Демо-исполнитель',
      albumTitle: 'Демо-альбом',
      genre: spec.genre,
      durationSec: spec.seconds,
      audioUrl: makeToneUrl(spec.freqs, spec.seconds),
      coverUrl: '',
    }));
  }
  return cachedTracks;
}

export function buildDemoLibrary(): LibraryData {
  const tracks = getDemoTracks();
  const ids = tracks.map((t) => t.id);
  const collections: LibraryCollection[] = [
    { id: 'fav_demo', name: 'Любимые треки', kind: 'playlist', special: 'favorites', trackIds: [] },
    { id: 'rec_demo', name: 'Luma под вас', kind: 'playlist', special: 'recommended', trackIds: ids.slice(2) },
    { id: 'album_demo', name: 'Демо-альбом', kind: 'album', special: null, trackIds: ids.slice(0, 4) },
    { id: 'pl_demo_1', name: 'Мой первый плейлист', kind: 'playlist', special: null, trackIds: [ids[0], ids[2], ids[4]].filter((x): x is string => x !== undefined) },
  ];
  return { tracks, collections };
}
