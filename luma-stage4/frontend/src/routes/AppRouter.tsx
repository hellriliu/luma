import { BrowserRouter, Route, Routes } from 'react-router-dom';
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
import { StubPage } from '@/pages/StubPage';
import { TrackPage } from '@/pages/TrackPage';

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
            <Route path="stats" element={<StubPage title="Статистика" stage={6} />} />
            <Route path="recommendations" element={<StubPage title="Рекомендации" stage={6} />} />
            <Route path="profile" element={<ProfilePage />} />

            <Route element={<RequireAdmin />}>
              <Route path="admin" element={<StubPage title="Админ-панель" stage={7} />} />
              <Route path="admin/tracks" element={<StubPage title="Админ: треки" stage={7} />} />
              <Route path="admin/users" element={<StubPage title="Админ: пользователи" stage={7} />} />
              <Route path="admin/monitoring" element={<StubPage title="Админ: мониторинг" stage={7} />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
