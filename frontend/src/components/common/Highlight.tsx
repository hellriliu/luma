import styles from './Highlight.module.scss';

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

interface Props {
  text: string;
  /** Слова запроса (нижний регистр) */
  tokens: readonly string[];
}

/** Подсветка совпадений с поисковым запросом */
export function Highlight({ text, tokens }: Props) {
  const valid = tokens.filter((t) => t.length > 0);
  if (valid.length === 0) return <>{text}</>;
  const pattern = new RegExp(`(${valid.map(escapeRegExp).join('|')})`, 'giu');
  // split с группой захвата: нечётные элементы — совпадения
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark key={index} className={styles.mark}>
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
