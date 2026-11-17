import { describe, expect, it } from 'vitest';
import { buildKeywords, matchesKeywords, pickSearchKey, searchTokens, tokenize } from './searchKeywords';

describe('searchKeywords', () => {
  it('разбивает на слова без знаков препинания', () => {
    expect(tokenize('Привет, Мир! R&B 2024')).toEqual(['привет', 'мир', 'r', 'b', '2024']);
  });

  it('строит префиксы от 2 символов', () => {
    const keywords = buildKeywords(['Мир']);
    expect(keywords).toContain('ми');
    expect(keywords).toContain('мир');
    expect(keywords).not.toContain('м');
  });

  it('ограничивает длину префикса', () => {
    const keywords = buildKeywords(['а'.repeat(40)]);
    expect(Math.max(...keywords.map((k) => k.length))).toBe(20);
  });

  it('выбирает самое длинное слово запроса', () => {
    expect(pickSearchKey(searchTokens('ab abcdef abc'))).toBe('abcdef');
  });

  it('игнорирует однобуквенные слова запроса', () => {
    expect(searchTokens('я ab')).toEqual(['ab']);
  });

  it('проверяет, что все слова запроса есть среди префиксов', () => {
    const keywords = new Set(buildKeywords(['Демо трек', 'Исполнитель']));
    expect(matchesKeywords(keywords, searchTokens('дем исп'))).toBe(true);
    expect(matchesKeywords(keywords, searchTokens('дем рок'))).toBe(false);
  });
});
