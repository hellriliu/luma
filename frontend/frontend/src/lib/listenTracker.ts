/**
 * Учёт одного прослушивания (ТЗ 4.1.1, аналитический блок, п. «а»).
 * Чистая логика без DOM и Firebase — легко тестируется.
 *
 * Прослушанное время считается по приращениям позиции воспроизведения: большие
 * скачки (перемотка) и движение назад не засчитываются.
 */

export interface ListenEvent {
  /** UUID сессии: служит id документа, поэтому повторная отправка не создаёт дубль */
  id: string;
  userId: string;
  trackId: string;
  startedAtMs: number;
  listenedSec: number;
  completionPercent: number; // 0..100
  isRepeat: boolean;
  skipped: boolean;
}

export type EndReason = 'ended' | 'switched';

/** Приращение позиции больше этого значения считается перемоткой */
export const MAX_TICK_JUMP_SEC = 2.5;
/** Прослушивания короче не записываются (случайные клики) */
export const MIN_LISTEN_SEC = 1;
/** Если трек оборван раньше этой доли — это пропуск (skip) */
export const SKIP_THRESHOLD_PERCENT = 30;

export interface StartParams {
  userId: string;
  trackId: string;
  durationSec: number;
  nowMs: number;
  isRepeat: boolean;
}

interface Session extends StartParams {
  id: string;
  listenedSec: number;
  lastPosition: number | null;
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

export class ListenTracker {
  private session: Session | null = null;

  constructor(private readonly newId: () => string) {}

  get currentTrackId(): string | null {
    return this.session?.trackId ?? null;
  }

  start(params: StartParams): void {
    this.session = { ...params, id: this.newId(), listenedSec: 0, lastPosition: null };
  }

  /** Вызывается на каждом timeupdate, пока трек играет */
  tick(positionSec: number): void {
    const session = this.session;
    if (session === null) return;
    if (session.lastPosition !== null) {
      const delta = positionSec - session.lastPosition;
      if (delta > 0 && delta <= MAX_TICK_JUMP_SEC) session.listenedSec += delta;
    }
    session.lastPosition = positionSec;
  }

  /** Закрывает сессию и возвращает событие (null — слишком короткое прослушивание) */
  finish(reason: EndReason, durationSec?: number): ListenEvent | null {
    const event = this.snapshot(reason, durationSec);
    this.session = null;
    return event;
  }

  /** Текущее состояние без закрытия сессии (запись при закрытии вкладки) */
  peek(): ListenEvent | null {
    return this.snapshot('switched');
  }

  private snapshot(reason: EndReason, durationOverride?: number): ListenEvent | null {
    const session = this.session;
    if (session === null) return null;

    const duration = durationOverride && durationOverride > 0 ? durationOverride : session.durationSec;
    const listened = duration > 0 ? Math.min(session.listenedSec, duration) : session.listenedSec;
    if (listened < MIN_LISTEN_SEC) return null;

    const completion = duration > 0 ? round1(Math.min(100, (listened / duration) * 100)) : 0;
    return {
      id: session.id,
      userId: session.userId,
      trackId: session.trackId,
      startedAtMs: session.nowMs,
      listenedSec: round1(listened),
      completionPercent: completion,
      isRepeat: session.isRepeat,
      skipped: reason !== 'ended' && completion < SKIP_THRESHOLD_PERCENT,
    };
  }
}
