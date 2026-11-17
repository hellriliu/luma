/**
 * Палитра исходника luma.py. Единственный источник для MUI-темы;
 * SASS-копия лежит в styles/_variables.scss (совпадение проверяет palette.test.ts).
 */
export const palette = {
  bg: '#091540',
  sidebar: '#060E2B',
  card: '#3D518C',
  header: '#1E2A5A',
  player: '#060E2B',
  text: '#ABD2FA',
  textMuted: '#7692FF',
  accent: '#7692FF',
  hover: '#1B2CC1',
  cover: '#2A3A6B',
  handle: '#091540',
} as const;

/** Цвет «лайкнутого» сердца из исходника */
export const LIKE_COLOR = '#ff4757';

/** Размеры панелей (px) из исходника */
export const layoutSizes = {
  panelDefault: 250,
  panelMin: 200,
  panelMax: 400,
  playerHeight: 90,
  handleWidth: 5,
} as const;
