import { ErrorReporter } from '@/components/common/ErrorReporter';
import { LibrarySync } from '@/components/library/LibrarySync';
import { AudioEngine } from '@/components/player/AudioEngine';
import { ListenRecorder } from '@/components/player/ListenRecorder';
import { AppRouter } from '@/routes/AppRouter';

/** Корень клиентской части: синхронизация медиатеки, аудиодвижок, запись прослушиваний и роутер */
export default function ClientApp() {
  return (
    <>
      <LibrarySync />
      <AudioEngine />
      <ListenRecorder />
      <ErrorReporter />
      <AppRouter />
    </>
  );
}
