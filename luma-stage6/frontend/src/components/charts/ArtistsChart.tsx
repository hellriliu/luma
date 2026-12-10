import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ru } from '@/i18n/ru';
import type { ArtistStat } from '@/lib/analyticsApi';
import { axisColor, gridColor, tooltipStyle } from '@/theme/chartColors';
import { palette } from '@/theme/palette';
import { ChartCard } from './ChartCard';

/** Топ исполнителей по числу прослушиваний (горизонтальные столбцы) */
export function ArtistsChart({ data }: { data: ArtistStat[] }) {
  const rows = useMemo(() => data.map((a) => ({ name: a.artistName, value: a.count, minutes: a.minutes })), [data]);
  const height = Math.max(220, rows.length * 38 + 40);

  return (
    <ChartCard title={ru.stats.artistsTitle}>
      <div style={{ height }} role="img" aria-label={rows.map((r) => `${r.name}: ${r.value}`).join(', ')}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
            <XAxis type="number" allowDecimals={false} stroke={axisColor} />
            <YAxis type="category" dataKey="name" width={110} stroke={axisColor} />
            <Tooltip
              contentStyle={tooltipStyle}
              itemStyle={{ color: palette.text }}
              cursor={{ fill: gridColor, opacity: 0.4 }}
              formatter={(value: unknown): [string, string] => [String(value), ru.stats.listens]}
            />
            <Bar dataKey="value" fill={palette.accent} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
