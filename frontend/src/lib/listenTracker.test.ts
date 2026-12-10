import { describe, expect, it } from 'vitest';
import { ListenTracker, type StartParams } from './listenTracker';

let counter = 0;
const tracker = () => new ListenTracker(() => `id-${(counter += 1)}`);
const params = (over: Partial<StartParams> = {}): StartParams => ({
  userId: 'u1',
  trackId: 't1',
  durationSec: 100,
  nowMs: 1000,
  isRepeat: false,
  ...over,
});

/** Имитация воспроизведения: позиция растёт по 0.25 с до заданной секунды */
function play(t: ListenTracker, fromSec: number, toSec: number): void {
  for (let p = fromSec; p <= toSec; p += 0.25) t.tick(p);
}

describe('ListenTracker', () => {
  it('считает прослушанное время по приращениям позиции', () => {
    const t = tracker();
    t.start(params());
    play(t, 0, 60);
    const event = t.finish('switched');
    expect(event?.listenedSec).toBeCloseTo(60, 0);
    expect(event?.completionPercent).toBeCloseTo(60, 0);
    expect(event?.skipped).toBe(false);
  });

  it('перемотка вперёд не засчитывается', () => {
    const t = tracker();
    t.start(params());
    play(t, 0, 10);
    play(t, 80, 90); // прыжок на 80-ю секунду
    const event = t.finish('switched');
    expect(event?.listenedSec).toBeCloseTo(20, 0);
  });

  it('движение назад не засчитывается', () => {
    const t = tracker();
    t.start(params());
    play(t, 0, 20);
    t.tick(5);
    play(t, 5, 10);
    expect(t.finish('switched')?.listenedSec).toBeCloseTo(25, 0);
  });

  it('раннее переключение — skip', () => {
    const t = tracker();
    t.start(params());
    play(t, 0, 8);
    const event = t.finish('switched');
    expect(event?.skipped).toBe(true);
    expect(event?.completionPercent).toBeLessThan(30);
  });

  it('естественное окончание — не skip, даже если трек короткий', () => {
    const t = tracker();
    t.start(params({ durationSec: 20 }));
    play(t, 0, 19.5);
    const event = t.finish('ended');
    expect(event?.skipped).toBe(false);
    expect(event?.completionPercent).toBeGreaterThan(90);
  });

  it('слишком короткое прослушивание не записывается', () => {
    const t = tracker();
    t.start(params());
    play(t, 0, 0.5);
    expect(t.finish('switched')).toBeNull();
  });

  it('без начатой сессии событий нет', () => {
    expect(tracker().finish('ended')).toBeNull();
  });

  it('listenedSec не превышает длительность трека', () => {
    const t = tracker();
    t.start(params({ durationSec: 10 }));
    play(t, 0, 20);
    expect(t.finish('ended')?.listenedSec).toBe(10);
  });

  it('id одинаков у peek и finish (идемпотентность записи)', () => {
    const t = tracker();
    t.start(params());
    play(t, 0, 30);
    expect(t.peek()?.id).toBe(t.finish('switched')?.id);
  });

  it('сохраняет флаг повтора и время старта', () => {
    const t = tracker();
    t.start(params({ isRepeat: true, nowMs: 5555 }));
    play(t, 0, 50);
    const event = t.finish('ended');
    expect(event?.isRepeat).toBe(true);
    expect(event?.startedAtMs).toBe(5555);
  });
});
