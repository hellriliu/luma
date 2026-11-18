import { LibrarySync } from '@/components/library/LibrarySync';
import { AudioEngine } from '@/components/player/AudioEngine';
import { AppRouter } from '@/routes/AppRouter';

/** Корень клиентской части: синхронизация медиатеки с Firestore, аудиодвижок и роутер */
export default function ClientApp() {
  return (
    <>
      <LibrarySync />
      <AudioEngine />
      <AppRouter />
    </>
  );
}
