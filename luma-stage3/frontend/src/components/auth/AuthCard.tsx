import type { ReactNode } from 'react';
import { ru } from '@/i18n/ru';
import styles from './AuthCard.module.scss';

/** Карточка страниц входа и регистрации */
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.logo}>{ru.app.name}</h1>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </div>
    </main>
  );
}
