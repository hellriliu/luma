/** Период статистики: даты в формате YYYY-MM-DD по местному времени пользователя. */
export const MAX_PERIOD_DAYS = 366;

export type RangeError = 'format' | 'order' | 'length';

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Дата → «YYYY-MM-DD» по местному времени (toISOString дал бы UTC и сдвиг дня) */
export function toIsoDate(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIso(value: string): Date | null {
  const match = ISO.exec(value);
  if (match === null) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return toIsoDate(date) === value ? date : null; // отсеивает 2026-02-31
}

/** Последние `days` дней, включая сегодняшний */
export function presetRange(days: number, today: Date): { from: string; to: string } {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1));
  return { from: toIsoDate(start), to: toIsoDate(today) };
}

/** Число дней в периоде (обе границы включительно) */
export function periodDays(from: string, to: string): number {
  const a = parseIso(from);
  const b = parseIso(to);
  if (a === null || b === null) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1;
}

export function validateRange(from: string, to: string): RangeError | null {
  if (parseIso(from) === null || parseIso(to) === null) return 'format';
  const days = periodDays(from, to);
  if (days < 1) return 'order';
  if (days > MAX_PERIOD_DAYS) return 'length';
  return null;
}
