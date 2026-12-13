import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Skeleton from '@mui/material/Skeleton';
import { RequireAdmin, RequireAuth } from '@/components/auth/RequireAuth';
import { AppShell } from '@/components/layout/AppShell';
import { AlbumPage } from '@/pages/AlbumPage';
import { ArtistPage } from '@/pages/ArtistPage';
import { CollectionPage } from '@/pages/CollectionPage';
import { HardRedirect } from '@/pages/HardRedirect';
import { HistoryPage } from '@/pages/HistoryPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SearchPage } from '@/pages/SearchPage';
import { TrackPage } from '@/pages/TrackPage';

// Тяжёлые страницы (графики Recharts) грузятся отдельным чанком — только при открытии
const StatsPage = lazy(() => import('@/pages/StatsPage').then((m) => ({ default: m.StatsPage })));
const RecommendationsPage = lazy(() =>
  import('@/pages/RecommendationsPage').then((m) => ({ default: m.RecommendationsPage })),
);

const AdminHomePage = lazy(() => import('@/pages/AdminHomePage').then((m) => ({ default: m.AdminHomePage })));
const AdminContentPage = lazy(() => import('@/pages/AdminContentPage').then((m) => ({ default: m.AdminContentPage })));
const AdminUsersPage = lazy(() => import('@/pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })));
const AdminMonitoringPage = lazy(() =>
  import('@/pages/AdminMonitoringPage').then((m) => ({ default: m.AdminMonitoringPage })),
);

const pageFallback = <Skeleton variant="rounded" height={280} sx={{ m: 1 }} aria-busy="true" />;

/**
 * Маршруты авторизованной части (React Router внутри Next.js catch-all).
 * RequireAuth — для вошедших, RequireAdmin — для роли admin (дополнительно к Security Rules).
 * Заглушки заменяются реальными страницами на указанных этапах.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* /login и /register обслуживает Next.js — полная загрузка страницы */}
        <Route path="/login" element={<HardRedirect to="/login" />} />
        <Route path="/register" element={<HardRedirect to="/register" />} />

        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="track/:id" element={<TrackPage />} />
            <Route path="artist/:id" element={<ArtistPage />} />
            <Route path="album/:id" element={<AlbumPage />} />
            <Route path="playlist/:id" element={<CollectionPage />} />
            <Route path="favorites" element={<CollectionPage favorites />} />
            <Route path="history" element={<HistoryPage />} />
            <Route
              path="stats"
              element={
                <Suspense fallback={pageFallback}>
                  <StatsPage />
                </Suspense>
              }
            />
            <Route
              path="recommendations"
              element={
                <Suspense fallback={pageFallback}>
                  <RecommendationsPage />
                </Suspense>
              }
            />
            <Route path="profile" element={<ProfilePage />} />

            <Route element={<RequireAdmin />}>
              <Route path="admin" element={<Suspense fallback={pageFallback}><AdminHomePage /></Suspense>} />
              <Route path="admin/tracks" element={<Suspense fallback={pageFallback}><AdminContentPage /></Suspense>} />
              <Route path="admin/users" element={<Suspense fallback={pageFallback}><AdminUsersPage /></Suspense>} />
              <Route path="admin/monitoring" element={<Suspense fallback={pageFallback}><AdminMonitoringPage /></Suspense>} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
