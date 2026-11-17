/** Сериализуемое подмножество трека для Redux и плеера (без Timestamp) */
export interface PlayerTrack {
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
}

/** Режим повтора: выкл / весь список / один трек */
export type RepeatMode = 'off' | 'all' | 'one';
