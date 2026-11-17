import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import SearchIcon from '@mui/icons-material/Search';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import InputBase from '@mui/material/InputBase';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { ru } from '@/i18n/ru';
import { logoutUser } from '@/lib/authService';
import { useAppSelector } from '@/store/hooks';
import { palette } from '@/theme/palette';
import styles from './TopBar.module.scss';

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Верхняя панель: живой поиск (debounce 300 мс, адрес /search?q=) и круглая
 * кнопка профиля с меню. Буква на кнопке — первая буква имени (в исходнике — «L»).
 */
export function TopBar() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const user = useAppSelector((state) => state.auth.user);

  const urlQuery = pathname === '/search' ? (params.get('q') ?? '') : '';
  const [value, setValue] = useState(urlQuery);
  // Последний запрос, который уже отправлен в адресную строку
  const lastSent = useRef(urlQuery.trim());

  // Внешнее изменение адреса (кнопка «назад», ссылка) → обновить поле
  useEffect(() => {
    if (pathname === '/search' && urlQuery.trim() !== lastSent.current) {
      lastSent.current = urlQuery.trim();
      setValue(urlQuery);
    }
  }, [pathname, urlQuery]);

  // Debounce: переход на /search после паузы в наборе
  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed === lastSent.current) return undefined;
    const timer = setTimeout(() => {
      lastSent.current = trimmed;
      if (trimmed) {
        navigate(`/search?q=${encodeURIComponent(trimmed)}`, { replace: pathname === '/search' });
      } else if (pathname === '/search') {
        navigate('/search', { replace: true });
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, pathname, navigate]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = value.trim();
    lastSent.current = trimmed;
    if (trimmed) navigate(`/search?q=${encodeURIComponent(trimmed)}`, { replace: pathname === '/search' });
  };

  // ---------- меню профиля ----------
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const go = (path: string): void => {
    setAnchor(null);
    navigate(path);
  };
  const handleLogout = async (): Promise<void> => {
    setAnchor(null);
    await logoutUser();
    window.location.assign('/login');
  };

  const initial = user?.displayName.trim().charAt(0).toUpperCase() || ru.profile.initial;

  return (
    <div className={styles.bar}>
      <form className={styles.searchWrap} onSubmit={handleSubmit} role="search">
        <InputBase
          fullWidth
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={ru.search.placeholder}
          inputProps={{ 'aria-label': ru.nav.search }}
          startAdornment={
            <InputAdornment position="start">
              <SearchIcon sx={{ color: palette.textMuted }} />
            </InputAdornment>
          }
          sx={{
            height: 40,
            px: 2,
            borderRadius: '20px',
            bgcolor: palette.card,
            color: palette.text,
            '& input::placeholder': { color: palette.textMuted, opacity: 1 },
          }}
        />
      </form>
      <Button
        className={styles.profile}
        variant="contained"
        aria-label={ru.nav.profile}
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        sx={{ minWidth: 40, width: 40, height: 40, p: 0, borderRadius: '50%', fontSize: 16 }}
      >
        {initial}
      </Button>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        <MenuItem onClick={() => go('/profile')}>{ru.profile.title}</MenuItem>
        <MenuItem onClick={() => go('/history')}>{ru.menu.history}</MenuItem>
        <MenuItem onClick={() => go('/recommendations')}>{ru.menu.recommendations}</MenuItem>
        <MenuItem onClick={() => go('/stats')}>{ru.menu.stats}</MenuItem>
        {user?.role === 'admin' ? <MenuItem onClick={() => go('/admin')}>{ru.menu.admin}</MenuItem> : null}
        <Divider />
        <MenuItem onClick={() => void handleLogout()}>{ru.profile.logout}</MenuItem>
      </Menu>
    </div>
  );
}
