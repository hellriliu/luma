import type { ReactNode } from 'react';
import styles from './DetailHeader.module.scss';

interface Props {
  label: string;
  title: string;
  /** Обложка (URL) или иконка-заглушка */
  coverUrl?: string;
  icon: string;
  roundCover?: boolean;
  /** Строка под названием: «Luma • 3 трека, 4:05», ссылки на исполнителя и т.п. */
  meta: ReactNode;
  actions?: ReactNode;
}

/** Общая шапка страниц альбома, плейлиста, трека и исполнителя (200×200, метка, название 48px) */
export function DetailHeader({ label, title, coverUrl, icon, roundCover = false, meta, actions }: Props) {
  return (
    <section className={styles.header}>
      <div className={`${styles.cover} ${roundCover ? styles.round : ''}`} aria-hidden="true">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="" />
        ) : (
          icon
        )}
      </div>
      <div className={styles.info}>
        <div className={styles.label}>{label}</div>
        <h1 className={styles.name}>{title}</h1>
        <div className={styles.meta}>{meta}</div>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
    </section>
  );
}
