import { palette } from '@/theme/palette';

interface Props {
  src?: string;
  icon?: string;
  size: number;
}

/** Квадратная обложка: картинка или иконка-заглушка (как 🎵 в исходнике) */
export function Cover({ src, icon = '🎵', size }: Props) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        flex: 'none',
        borderRadius: 5,
        background: palette.card,
        color: palette.text,
        display: 'grid',
        placeItems: 'center',
        fontSize: Math.round(size * 0.45),
        overflow: 'hidden',
      }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} style={{ objectFit: 'cover' }} />
      ) : (
        icon
      )}
    </div>
  );
}
