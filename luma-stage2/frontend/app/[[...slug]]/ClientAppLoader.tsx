'use client';

import dynamic from 'next/dynamic';
import { AppSkeleton } from '@/components/common/AppSkeleton';

// ssr: false — React Router и аудио работают только в браузере;
// пока грузится бандл, показывается каркас (skeleton).
const ClientApp = dynamic(() => import('@/client/ClientApp'), {
  ssr: false,
  loading: () => <AppSkeleton />,
});

export function ClientAppLoader() {
  return <ClientApp />;
}
