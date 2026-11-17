import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LIKE_COLOR, palette } from './palette';

const scss = readFileSync(join(__dirname, '../styles/_variables.scss'), 'utf8');

const map: Record<keyof typeof palette, string> = {
  bg: 'bg-color',
  sidebar: 'sidebar-color',
  card: 'card-color',
  header: 'header-color',
  player: 'player-color',
  text: 'text-color',
  textMuted: 'text-muted',
  accent: 'accent-color',
  hover: 'hover-color',
  cover: 'cover-color',
  handle: 'handle-color',
};

function scssValue(name: string): string | undefined {
  const match = new RegExp(`\\$${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(scss);
  return match?.[1]?.toLowerCase();
}

describe('палитра: SASS совпадает с TypeScript', () => {
  (Object.keys(map) as Array<keyof typeof palette>).forEach((key) => {
    it(`${key}`, () => {
      expect(scssValue(map[key])).toBe(palette[key].toLowerCase());
    });
  });

  it('цвет лайка', () => {
    expect(scssValue('like-color')).toBe(LIKE_COLOR.toLowerCase());
  });
});
