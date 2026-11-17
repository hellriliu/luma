import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = {
  title: 'Вход',
  description: 'Войдите в Luma, чтобы слушать музыку и получать персональные рекомендации.',
};

// useSearchParams (параметр ?next=) требует Suspense при статической генерации
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
