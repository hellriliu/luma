import { describe, expect, it } from 'vitest';
import { periodDays, presetRange, toIsoDate, validateRange } from './period';

describe('period', () => {
  it('форматирует дату по местному времени', () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('пресет включает сегодняшний день', () => {
    expect(presetRange(7, new Date(2026, 10, 20))).toEqual({ from: '2026-11-14', to: '2026-11-20' });
    expect(presetRange(1, new Date(2026, 10, 20))).toEqual({ from: '2026-11-20', to: '2026-11-20' });
  });

  it('пресет переходит через границу месяца и года', () => {
    expect(presetRange(30, new Date(2026, 0, 10)).from).toBe('2025-12-12');
  });

  it('считает дни включительно', () => {
    expect(periodDays('2026-11-01', '2026-11-01')).toBe(1);
    expect(periodDays('2026-11-01', '2026-11-30')).toBe(30);
  });

  it('проверяет порядок, длину и формат', () => {
    expect(validateRange('2026-11-05', '2026-11-01')).toBe('order');
    expect(validateRange('2025-01-01', '2026-11-01')).toBe('length');
    expect(validateRange('2026-02-31', '2026-03-01')).toBe('format');
    expect(validateRange('', '2026-03-01')).toBe('format');
    expect(validateRange('2026-11-01', '2026-11-30')).toBeNull();
  });

  it('год (366 дней) допустим, 367 — нет', () => {
    expect(validateRange('2025-11-20', '2026-11-20')).toBeNull();
    expect(validateRange('2025-11-19', '2026-11-20')).toBe('length');
  });
});
