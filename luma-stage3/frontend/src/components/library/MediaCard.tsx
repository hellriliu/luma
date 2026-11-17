import { memo } from 'react';
import { ru } from '@/i18n/ru';
import { collectionPath } from '@/lib/paths';
import type { LibraryCollection } from '@/types/library';
import { EntityCard } from './EntityCard';

/** Карточка главной: обложка-заглушка 💿/🖼️, название, подпись «Альбом»/«Плейлист» */
export const MediaCard = memo(function MediaCard({ collection }: { collection: LibraryCollection }) {
  const isAlbum = collection.kind === 'album';
  return (
    <EntityCard
      to={collectionPath(collection)}
      title={collection.name}
      subtitle={isAlbum ? ru.collection.album : ru.collection.playlist}
      icon={isAlbum ? '💿' : '🖼️'}
    />
  );
});
