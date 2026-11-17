import { memo } from 'react';
import { Link } from 'react-router-dom';
import styles from './MediaCard.module.scss';

interface Props {
  to: string;
  title: string;
  subtitle: string;
  icon: string;
  imageUrl?: string;
  round?: boolean;
}

/** Универсальная карточка (альбом, исполнитель, плейлист): обложка, название, подпись */
export const EntityCard = memo(function EntityCard({ to, title, subtitle, icon, imageUrl, round = false }: Props) {
  return (
    <Link to={to} className={styles.card}>
      <div className={`${styles.cover} ${round ? styles.round : ''}`} aria-hidden="true">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className={styles.image} />
        ) : (
          icon
        )}
      </div>
      <div className={styles.title}>{title}</div>
      <div className={styles.subtitle}>{subtitle}</div>
    </Link>
  );
});
