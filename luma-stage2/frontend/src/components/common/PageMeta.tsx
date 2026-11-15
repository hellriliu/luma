import { Helmet } from 'react-helmet-async';
import { ru } from '@/i18n/ru';

interface Props {
  title: string;
  description?: string;
}

/** Meta-теги страницы: title, description, Open Graph (ТЗ: React Helmet на каждой странице) */
export function PageMeta({ title, description = ru.app.description }: Props) {
  const fullTitle = `${title} — Luma`;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={ru.app.name} />
    </Helmet>
  );
}
