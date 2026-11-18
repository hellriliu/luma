/** Запись истории прослушиваний (документ listens) */
export interface ListenItem {
  id: string;
  trackId: string;
  startedAtMs: number;
  listenedSec: number;
  completionPercent: number;
  isRepeat: boolean;
  skipped: boolean;
}
