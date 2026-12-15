import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';

/** Разрешаем только локальные пути — защита от open redirect */
export function safeNextPath(value: string | null): string {
  if (value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/login') && !value.startsWith('/register')) {
    return value;
  }
  return '/';
}

/** На страницах входа/регистрации: если пользователь уже вошёл — перейти в приложение */
export function useAuthRedirect(): void {
  const router = useRouter();
  const params = useSearchParams();
  const status = useAppSelector((state) => state.auth.status);
  const next = safeNextPath(params?.get('next') ?? null);

  useEffect(() => {
    if (status === 'authenticated') router.replace(next);
  }, [status, next, router]);
}
