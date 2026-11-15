import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { CollectionPage } from '@/pages/CollectionPage';
import { HardRedirect } from '@/pages/HardRedirect';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { StubPage } from '@/pages/StubPage';

/**
 * Маршруты авторизованной части (React Router внутри Next.js catch-all).
 * Guards RequireAuth/RequireAdmin добавляются на Этапах 3 и 7;
 * страницы-заглушки заменяются реальными на указанных этапах.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<HardRedirect to="/login" />} />
        <Route path="/register" element={<HardRedirect to="/register" />} />

        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="search" element={<StubPage title="Поиск" stage={3} />} />
          <Route path="track/:id" element={<StubPage title="Трек" stage={3} />} />
          <Route path="artist/:id" element={<StubPage title="Исполнитель" stage={3} />} />
          <Route path="album/:id" element={<CollectionPage />} />
          <Route path="playlist/:id" element={<CollectionPage />} />
          <Route path="favorites" element={<CollectionPage favorites />} />
          <Route path="history" element={<StubPage title="История прослушиваний" stage={4} />} />
          <Route path="stats" element={<StubPage title="Статистика" stage={6} />} />
          <Route path="recommendations" element={<StubPage title="Рекомендации" stage={6} />} />
          <Route path="profile" element={<StubPage title="Профиль" stage={3} />} />
          <Route path="admin" element={<StubPage title="Админ-панель" stage={7} />} />
          <Route path="admin/tracks" element={<StubPage title="Админ: треки" stage={7} />} />
          <Route path="admin/users" element={<StubPage title="Админ: пользователи" stage={7} />} />
          <Route path="admin/monitoring" element={<StubPage title="Админ: мониторинг" stage={7} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
