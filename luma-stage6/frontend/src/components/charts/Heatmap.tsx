import { useMemo } from 'react';
import { ru } from '@/i18n/ru';
import type { HeatCell } from '@/lib/analyticsApi';
import { palette } from '@/theme/palette';
import { ChartCard } from './ChartCard';
import styles from './Heatmap.module.scss';

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const DAYS = [0, 1, 2, 3, 4, 5, 6];

/** Подписи часов показываем через 3 часа, чтобы не слипались */
const showHour = (hour: number): boolean => hour % 3 === 0;

/** Тепловая карта активности: день недели × час. Чем ярче ячейка, тем больше прослушиваний. */
export function Heatmap({ data }: { data: HeatCell[] }) {
  const { counts, max } = useMemo(() => {
    const grid = new Map<string, number>();
    let peak = 0;
    for (const cell of data) {
      grid.set(`${cell.weekday}-${cell.hour}`, cell.count);
      peak = Math.max(peak, cell.count);
    }
    return { counts: grid, max: peak };
  }, [data]);

  return (
    <ChartCard title={ru.stats.heatmapTitle}>
      <div className={styles.scroll}>
        <div className={styles.grid} role="img" aria-label={ru.stats.heatmapTitle}>
          <span />
          {HOURS.map((hour) => (
            <span key={`h${hour}`} className={styles.hourLabel}>
              {showHour(hour) ? hour : ''}
            </span>
          ))}
          {DAYS.map((day) => (
            <Row key={day} day={day} counts={counts} max={max} />
          ))}
        </div>
      </div>
    </ChartCard>
  );
}

function Row({ day, counts, max }: { day: number; counts: Map<string, number>; max: number }) {
  const dayName = ru.stats.weekdays[day] ?? '';
  return (
    <>
      <span className={styles.dayLabel}>{dayName}</span>
      {HOURS.map((hour) => {
        const count = counts.get(`${day}-${hour}`) ?? 0;
        // Прозрачность акцентного цвета растёт с числом прослушиваний
        const alpha = count === 0 || max === 0 ? 0 : 0.25 + 0.75 * (count / max);
        return (
          <span
            key={hour}
            className={styles.cell}
            title={ru.stats.heatmapCell(dayName, hour, count)}
            style={count > 0 ? { background: `color-mix(in srgb, ${palette.accent} ${Math.round(alpha * 100)}%, ${palette.card})` } : undefined}
          />
        );
      })}
    </>
  );
}
