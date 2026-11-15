'use client';

import Link from 'next/link';
import Button from '@mui/material/Button';

interface Props {
  title: string;
  linkHref: string;
  linkLabel: string;
}

/** Временная заглушка страниц входа/регистрации (формы Formik + Yup — Этап 3) */
export function AuthStub({ title, linkHref, linkLabel }: Props) {
  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div>
        <h1 style={{ margin: '0 0 12px' }}>{title}</h1>
        <p style={{ margin: '0 0 20px', opacity: 0.8 }}>Форма будет реализована на Этапе 3.</p>
        <Button component={Link} href={linkHref} variant="contained">
          {linkLabel}
        </Button>
      </div>
    </main>
  );
}
