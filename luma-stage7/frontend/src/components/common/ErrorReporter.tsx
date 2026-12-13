import { useEffect, useRef } from 'react';
import { reportClientError } from '@/lib/errorReporting';
import { useAppSelector } from '@/store/hooks';

/** Невидимый компонент: необработанные ошибки и отклонённые промисы → коллекция errors (мониторинг) */
export function ErrorReporter(): null {
  const uid = useAppSelector((state) => state.auth.user?.uid ?? null);
  const uidRef = useRef(uid);
  uidRef.current = uid;

  useEffect(() => {
    const onError = (event: ErrorEvent): void => {
      const user = uidRef.current;
      // event.error пуст у ошибок загрузки ресурсов (картинки, аудио) — их не пишем
      if (user !== null && event.error !== undefined && event.error !== null) {
        reportClientError(user, event.error, window.location.pathname);
      }
    };
    const onRejection = (event: PromiseRejectionEvent): void => {
      const user = uidRef.current;
      if (user !== null) reportClientError(user, event.reason, window.location.pathname);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
