import { memo, type MouseEvent } from 'react';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import IconButton from '@mui/material/IconButton';
import { useLibraryActions } from '@/hooks/useLibraryActions';
import { ru } from '@/i18n/ru';
import { useAppSelector } from '@/store/hooks';
import { selectLikedSet } from '@/store/librarySlice';
import { LIKE_COLOR, palette } from '@/theme/palette';
import type { PlayerTrack } from '@/types/player';

interface Props {
  track: PlayerTrack;
  size?: 'small' | 'medium';
}

/**
 * Сердечко: состояние берётся из одного места (плейлист «Любимые треки»),
 * поэтому в списке, плеере и на других страницах оно всегда синхронно.
 * Изменение применяется мгновенно, запись в Firestore идёт в фоне.
 */
export const LikeButton = memo(function LikeButton({ track, size = 'medium' }: Props) {
  const { toggleLike } = useLibraryActions();
  const liked = useAppSelector((state) => selectLikedSet(state).has(track.id));

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    event.stopPropagation(); // не запускать трек по клику на строку
    toggleLike(track);
  };

  return (
    <IconButton
      size={size}
      onClick={handleClick}
      aria-label={liked ? ru.likes.remove : ru.likes.add}
      aria-pressed={liked}
      sx={{ color: liked ? LIKE_COLOR : palette.textMuted, '&:hover': { backgroundColor: palette.hover } }}
    >
      {liked ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
    </IconButton>
  );
});
