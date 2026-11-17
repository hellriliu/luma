/** Жанры для онбординга и каталога (value хранится в Firestore) */
export const GENRES = [
  { value: 'pop', label: 'Поп' },
  { value: 'rock', label: 'Рок' },
  { value: 'hip-hop', label: 'Хип-хоп' },
  { value: 'electronic', label: 'Электроника' },
  { value: 'jazz', label: 'Джаз' },
  { value: 'classical', label: 'Классика' },
  { value: 'ambient', label: 'Эмбиент' },
  { value: 'folk', label: 'Фолк' },
  { value: 'metal', label: 'Метал' },
  { value: 'rnb', label: 'R&B' },
] as const;

export function genreLabel(value: string): string {
  return GENRES.find((g) => g.value === value)?.label ?? value;
}
