import Button from '@mui/material/Button';
import { ru } from '@/i18n/ru';

interface Props {
  message?: string;
  onRetry: () => void;
}

/** Сообщение об ошибке загрузки с кнопкой «Повторить» */
export function LoadError({ message = ru.detail.loadError, onRetry }: Props) {
  return (
    <div role="alert" style={{ padding: 30, textAlign: 'center' }}>
      <p style={{ margin: '0 0 12px' }}>{message}</p>
      <Button variant="outlined" onClick={onRetry}>
        {ru.detail.retry}
      </Button>
    </div>
  );
}
