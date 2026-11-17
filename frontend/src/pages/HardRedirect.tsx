import { useEffect } from 'react';

/**
 * /login и /register обслуживает Next.js, а не React Router. Если в приложении
 * произошёл переход на такой адрес, делаем полную загрузку страницы.
 */
export function HardRedirect({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return null;
}
