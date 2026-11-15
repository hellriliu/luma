import type { Metadata } from 'next';
import { AuthStub } from '../_components/AuthStub';

export const metadata: Metadata = { title: 'Вход' };

export default function LoginPage() {
  return <AuthStub title="Вход" linkHref="/" linkLabel="На главную" />;
}
