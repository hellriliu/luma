import { Outlet, useLocation } from 'react-router-dom';
import { AppSkeleton } from '@/components/common/AppSkeleton';
import { ru } from '@/i18n/ru';
import { HardRedirect } from '@/pages/HardRedirect';
import { useAppSelector } from '@/store/hooks';
import { StubPage } from '@/pages/StubPage';

/** Guard: только для вошедших пользователей; иначе — на /login с возвратом после входа */
export function RequireAuth() {
  const status = useAppSelector((state) => state.auth.status);
  const { pathname, search } = useLocation();

  if (status === 'initializing') return <AppSkeleton />;
  if (status === 'unauthenticated') {
    const target = pathname === '/' ? '/login' : `/login?next=${encodeURIComponent(pathname + search)}`;
    return <HardRedirect to={target} />;
  }
  return <Outlet />;
}

/** Guard: только для роли admin (дополнительно к Security Rules на сервере) */
export function RequireAdmin() {
  const role = useAppSelector((state) => state.auth.user?.role);
  if (role !== 'admin') {
    return <StubPage title={ru.errors.forbiddenTitle} message={ru.errors.forbiddenText} />;
  }
  return <Outlet />;
}
