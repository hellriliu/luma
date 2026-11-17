/**
 * Поиск в Firestore: полнотекстового поиска нет, поэтому у документов хранится
 * массив searchKeywords — префиксы слов (минимум 2 символа, максимум 20).
 * Запрос: array-contains по самому длинному слову + фильтрация остальных слов на клиенте.
 * ВАЖНО: функции buildKeywords/tokenize продублированы в firebase/seed/seed.mjs.
 */
export const KEYWORD_MIN = 2;
export const KEYWORD_MAX = 20;

/** Разбиение на слова: буквы и цифры любого алфавита, нижний регистр */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 0);
}

/** Все префиксы слов из переданных полей (название, исполнитель, альбом, жанр…) */
export function buildKeywords(fields: readonly string[]): string[] {
  const result = new Set<string>();
  for (const word of fields.flatMap(tokenize)) {
    const clipped = word.slice(0, KEYWORD_MAX);
    for (let i = KEYWORD_MIN; i <= clipped.length; i += 1) {
      result.add(clipped.slice(0, i));
    }
  }
  return [...result];
}

/** Слова запроса, пригодные для поиска (≥ 2 символов) */
export function searchTokens(query: string): string[] {
  return tokenize(query)
    .filter((t) => t.length >= KEYWORD_MIN)
    .map((t) => t.slice(0, KEYWORD_MAX));
}

/** Ключ для array-contains: самое длинное слово запроса (самое избирательное) */
export function pickSearchKey(tokens: readonly string[]): string | null {
  let best: string | null = null;
  for (const token of tokens) {
    if (best === null || token.length > best.length) best = token;
  }
  return best;
}

/** Все слова запроса должны быть префиксами слов документа */
export function matchesKeywords(keywords: ReadonlySet<string>, tokens: readonly string[]): boolean {
  return tokens.every((token) => keywords.has(token));
}
