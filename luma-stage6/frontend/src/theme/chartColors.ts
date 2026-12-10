import { palette } from './palette';

/** Цвета графиков: акцент палитры Luma и близкие к ней оттенки (для различимых секторов) */
export const CHART_COLORS: readonly string[] = [
  palette.accent,
  palette.text,
  '#9B8CFF',
  '#5BC0BE',
  '#F2B880',
  '#E27D8B',
  palette.card,
  '#8FD694',
];

export const chartColor = (index: number): string => CHART_COLORS[index % CHART_COLORS.length] ?? palette.accent;

/** Общий стиль подсказок Recharts в цветах темы */
export const tooltipStyle = {
  backgroundColor: palette.header,
  border: `1px solid ${palette.card}`,
  borderRadius: 8,
  color: palette.text,
} as const;

export const axisColor = palette.textMuted;
export const gridColor = palette.card;
