import { useLocation, useNavigate } from 'react-router-dom';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import HomeIcon from '@mui/icons-material/Home';
import LibraryMusicIcon from '@mui/icons-material/LibraryMusic';
import QueueMusicIcon from '@mui/icons-material/QueueMusic';
import SearchIcon from '@mui/icons-material/Search';
import { ru } from '@/i18n/ru';
import { useAppDispatch } from '@/store/hooks';
import { setLeftDrawer, setRightDrawer } from '@/store/uiSlice';

/** Нижняя навигация для мобильных устройств */
export function MobileNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const current = pathname === '/' ? 'home' : pathname.startsWith('/search') ? 'search' : false;

  const handleChange = (_: unknown, value: string): void => {
    if (value === 'home') navigate('/');
    if (value === 'search') navigate('/search');
    if (value === 'library') dispatch(setLeftDrawer(true));
    if (value === 'queue') dispatch(setRightDrawer(true));
  };

  return (
    <BottomNavigation showLabels value={current} onChange={handleChange}>
      <BottomNavigationAction value="home" label={ru.nav.home} icon={<HomeIcon />} />
      <BottomNavigationAction value="search" label={ru.nav.search} icon={<SearchIcon />} />
      <BottomNavigationAction value="library" label={ru.nav.library} icon={<LibraryMusicIcon />} />
      <BottomNavigationAction value="queue" label={ru.queue.title} icon={<QueueMusicIcon />} />
    </BottomNavigation>
  );
}
