import { useEffect } from 'react';
import { AudioEngine } from '@/components/player/AudioEngine';
import { useLibraryLoader } from '@/hooks/useLibraryLoader';
import { AppRouter } from '@/routes/AppRouter';

/** Корень клиентской части: загрузка медиатеки, аудиодвижок и роутер */
export default function ClientApp() {
  const loadLibrary = useLibraryLoader();

  useEffect(() => {
    void loadLibrary(false);
    // Первичная загрузка один раз при монтировании
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <AudioEngine />
      <AppRouter />
    </>
  );
}
