import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { ru } from '@/i18n/ru';
import type { GenreStat } from '@/lib/analyticsApi';
import { genreLabel } from '@/lib/genres';
import { axisColor, chartColor, gridColor, tooltipStyle } from '@/theme/chartColors';
import { palette } from '@/theme/palette';
import { ChartCard } from './ChartCard';

type View = 'pie' | 'bar';

/** Популярность жанров: круговая или столбчатая диаграмма (переключатель) */
export function GenreChart({ data }: { data: GenreStat[] }) {
  const [view, setView] = useState<View>('pie');
  const rows = useMemo(
    () => data.map((g) => ({ name: genreLabel(g.genre), value: g.count, share: g.share, minutes: g.minutes })),
    [data],
  );

  const controls = (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={view}
      onChange={(_, next: View | null) => next !== null && setView(next)}
      aria-label={ru.stats.genresTitle}
    >
      <ToggleButton value="pie">{ru.stats.pie}</ToggleButton>
      <ToggleButton value="bar">{ru.stats.bar}</ToggleButton>
    </ToggleButtonGroup>
  );

  const formatter = (value: unknown, _name: unknown, item: { payload?: { share?: number } }): [string, string] => {
    const share = item.payload?.share;
    const percent = typeof share === 'number' ? ` (${Math.round(share * 100)}%)` : '';
    return [`${String(value)}${percent}`, ru.stats.listens];
  };

  return (
    <ChartCard title={ru.stats.genresTitle} controls={controls}>
      <div style={{ height: 300 }} role="img" aria-label={rows.map((r) => `${r.name}: ${r.value}`).join(', ')}>
        <ResponsiveContainer width="100%" height="100%">
          {view === 'pie' ? (
            <PieChart>
              <Pie data={rows} dataKey="value" nameKey="name" innerRadius={55} outerRadius={100} paddingAngle={2} stroke="none">
                {rows.map((row, index) => (
                  <Cell key={row.name} fill={chartColor(index)} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: palette.text }} formatter={formatter} />
              <Legend />
            </PieChart>
          ) : (
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" stroke={axisColor} />
              <YAxis allowDecimals={false} stroke={axisColor} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: palette.text }} cursor={{ fill: gridColor, opacity: 0.4 }} formatter={formatter} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {rows.map((row, index) => (
                  <Cell key={row.name} fill={chartColor(index)} />
                ))}
              </Bar>
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
