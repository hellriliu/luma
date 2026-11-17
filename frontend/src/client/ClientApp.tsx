import { useEffect } from 'react';
import { AudioEngine } from '@/components/player/AudioEngine';
import { useLibraryLoader } from '@/hooks/useLibraryLoader';
import { useAppSelector } from '@/store/hooks';
import { AppRouter } from '@/routes/AppRouter';

/** Корень клиентской части: загрузка медиатеки после входа, аудиодвижок и роутер */
export default function ClientApp() {
  const loadLibrary = useLibraryLoader();
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);

  useEffect(() => {
    if (uid !== null) void loadLibrary(false);
    // Загружаем при смене пользователя
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  return (
    <>
      <AudioEngine />
      <AppRouter />
    </>
  );
}
