import { Link, useLocation } from 'react-router-dom';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { ru } from '@/i18n/ru';

const ITEMS: ReadonlyArray<{ path: string; label: string }> = [
  { path: '/admin', label: ru.admin.nav.home },
  { path: '/admin/tracks', label: ru.admin.nav.content },
  { path: '/admin/users', label: ru.admin.nav.users },
  { path: '/admin/monitoring', label: ru.admin.nav.monitoring },
];

/** Навигация по разделам админ-панели */
export function AdminNav() {
  const { pathname } = useLocation();
  const current = ITEMS.find((item) => item.path === pathname)?.path ?? false;
  return (
    <Tabs value={current} variant="scrollable" scrollButtons="auto" aria-label={ru.admin.title} sx={{ mx: 1, mb: 1 }}>
      {ITEMS.map((item) => (
        <Tab key={item.path} value={item.path} label={item.label} component={Link} to={item.path} />
      ))}
    </Tabs>
  );
}
