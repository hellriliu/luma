import Button from '@mui/material/Button';
import type { FallbackProps } from 'react-error-boundary';
import { ru } from '@/i18n/ru';

/** Запасной экран Error Boundary. Отправка ошибок в Firestore (errors) — Этап 7 */
export function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div role="alert" style={{ padding: 40, textAlign: 'center' }}>
      <h2 style={{ margin: '0 0 12px' }}>{ru.errors.title}</h2>
      <p style={{ margin: '0 0 20px', opacity: 0.8 }}>{message}</p>
      <Button variant="contained" onClick={resetErrorBoundary}>
        {ru.errors.retry}
      </Button>
    </div>
  );
}
