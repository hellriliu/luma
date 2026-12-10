import { useMemo } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ru } from '@/i18n/ru';
import type { DayActivity } from '@/lib/analyticsApi';
import { axisColor, gridColor, tooltipStyle } from '@/theme/chartColors';
import { palette } from '@/theme/palette';
import { ChartCard } from './ChartCard';

/** «2026-11-20» → «20.11» */
const shortDate = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

/** Временная диаграмма активности: прослушивания (левая ось) и минуты (правая ось) по дням */
export function ActivityChart({ data }: { data: DayActivity[] }) {
  const rows = useMemo(() => data.map((d) => ({ ...d, label: shortDate(d.date) })), [data]);

  return (
    <ChartCard title={ru.stats.activityTitle}>
      <div style={{ height: 300 }} role="img" aria-label={ru.stats.activityTitle}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ right: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="label" stroke={axisColor} minTickGap={24} />
            <YAxis yAxisId="left" allowDecimals={false} stroke={axisColor} />
            <YAxis yAxisId="right" orientation="right" stroke={axisColor} />
            <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: palette.text }} labelStyle={{ color: palette.textMuted }} />
            <Legend />
            <Line yAxisId="left" type="monotone" dataKey="listens" name={ru.stats.listens} stroke={palette.accent} strokeWidth={2} dot={false} />
            <Line yAxisId="right" type="monotone" dataKey="minutes" name={ru.stats.minutes} stroke="#5BC0BE" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
