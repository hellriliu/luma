import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import SearchIcon from '@mui/icons-material/Search';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import InputBase from '@mui/material/InputBase';
import { ru } from '@/i18n/ru';
import { palette } from '@/theme/palette';
import styles from './TopBar.module.scss';

/**
 * Верхняя панель: поиск и круглая кнопка профиля «L».
 * Сейчас Enter ведёт на /search?q=; живой поиск с debounce — Этап 3,
 * буква профиля из displayName — Этап 3.
 */
export function TopBar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed) navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className={styles.bar}>
      <form className={styles.searchWrap} onSubmit={handleSubmit} role="search">
        <InputBase
          fullWidth
          value={query}
          onChange={(e) => setQuery(e.target.value)}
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
        onClick={() => navigate('/profile')}
        sx={{ minWidth: 40, width: 40, height: 40, p: 0, borderRadius: '50%', fontSize: 16 }}
      >
        {ru.profile.initial}
      </Button>
    </div>
  );
}
