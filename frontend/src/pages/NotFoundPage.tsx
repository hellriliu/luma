import { Link } from 'react-router-dom';
import Button from '@mui/material/Button';
import { PageMeta } from '@/components/common/PageMeta';
import { ru } from '@/i18n/ru';

/** Страница 404 */
export function NotFoundPage() {
  return (
    <>
      <PageMeta title={ru.errors.notFoundTitle} />
      <div style={{ padding: 40, textAlign: 'center' }}>
        <h1 style={{ margin: '0 0 12px', fontSize: 32 }}>404</h1>
        <p style={{ margin: '0 0 20px' }}>{ru.errors.notFoundText}</p>
        <Button component={Link} to="/" variant="contained">
          {ru.nav.home}
        </Button>
      </div>
    </>
  );
}
