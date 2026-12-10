import type { ReactNode } from 'react';
import styles from './ChartCard.module.scss';

interface Props {
  title: string;
  /** Элементы управления справа от заголовка (переключатель вида) */
  controls?: ReactNode;
  children: ReactNode;
}

/** Карточка-обёртка графика */
export function ChartCard({ title, controls, children }: Props) {
  return (
    <section className={styles.card} aria-label={title}>
      <div className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        {controls}
      </div>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
