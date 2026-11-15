import type { Metadata } from 'next';
import { AuthStub } from '../_components/AuthStub';

export const metadata: Metadata = { title: 'Регистрация' };

export default function RegisterPage() {
  return <AuthStub title="Регистрация" linkHref="/" linkLabel="На главную" />;
}
