import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ru } from '@/i18n/ru';
import '@/styles/global.scss';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: ru.app.title, template: '%s — Luma' },
  description: ru.app.description,
  openGraph: {
    title: ru.app.title,
    description: ru.app.description,
    siteName: ru.app.name,
    type: 'website',
    locale: 'ru_RU',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#091540',
};

/** Корневой layout (SSR-оболочка): язык, мета-теги, провайдеры */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
