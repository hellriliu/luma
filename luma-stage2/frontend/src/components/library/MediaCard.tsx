import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ru } from '@/i18n/ru';
import { collectionPath } from '@/lib/paths';
import type { LibraryCollection } from '@/types/library';
import styles from './MediaCard.module.scss';

/** Карточка главной: обложка-заглушка 💿/🖼️, название, подпись «Альбом»/«Плейлист» */
export const MediaCard = memo(function MediaCard({ collection }: { collection: LibraryCollection }) {
  const isAlbum = collection.kind === 'album';
  return (
    <Link to={collectionPath(collection)} className={styles.card}>
      <div className={styles.cover} aria-hidden="true">
        {isAlbum ? '💿' : '🖼️'}
      </div>
      <div className={styles.title}>{collection.name}</div>
      <div className={styles.subtitle}>{isAlbum ? ru.collection.album : ru.collection.playlist}</div>
    </Link>
  );
});
