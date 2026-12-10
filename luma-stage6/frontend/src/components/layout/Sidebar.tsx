import { memo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import HomeIcon from '@mui/icons-material/Home';
import RefreshIcon from '@mui/icons-material/Refresh';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import { CreatePlaylistDialog } from '@/components/library/CreatePlaylistDialog';
import { useLibraryLoader } from '@/hooks/useLibraryLoader';
import { ru, tracksCount } from '@/i18n/ru';
import { collectionPath } from '@/lib/paths';
import { useAppSelector } from '@/store/hooks';
import { selectCollections } from '@/store/librarySlice';
import { palette } from '@/theme/palette';
import type { LibraryCollection } from '@/types/library';
import styles from './Sidebar.module.scss';

interface ItemProps {
  collection: LibraryCollection;
  onNavigate?: () => void;
}

const SidebarItem = memo(function SidebarItem({ collection, onNavigate }: ItemProps) {
  const icon = collection.special === 'favorites' ? '❤️' : '🎵';
  const kind = collection.kind === 'album' ? ru.collection.album : ru.collection.playlist;
  return (
    <Link to={collectionPath(collection)} className={styles.item} onClick={onNavigate}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.text}>
        <span className={styles.title}>{collection.name}</span>
        <span className={styles.sub}>
          {kind} • {tracksCount(collection.trackIds.length)}
        </span>
      </span>
    </Link>
  );
});

interface Props {
  /** Закрыть drawer после перехода (мобильные) */
  onNavigate?: () => void;
}

/** Левая панель «Моя медиатека» */
export function Sidebar({ onNavigate }: Props) {
  const navigate = useNavigate();
  const collections = useAppSelector(selectCollections);
  const favorites = collections.find((c) => c.special === 'favorites');
  const others = collections.filter((c) => c.special !== 'favorites');
  const loadLibrary = useLibraryLoader();
  const [createOpen, setCreateOpen] = useState(false);

  const goHome = (): void => {
    navigate('/');
    onNavigate?.();
  };

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <Button
          startIcon={<HomeIcon />}
          onClick={goHome}
          sx={{ color: palette.text, fontSize: 18, justifyContent: 'flex-start', borderRadius: 2 }}
        >
          {ru.nav.home}
        </Button>
        <span className={styles.spacer} />
        <Tooltip title={ru.nav.refreshLibrary}>
          <IconButton
            className={styles.roundBtn}
            aria-label={ru.nav.refreshLibrary}
            onClick={() => void loadLibrary(true)}
          >
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title={ru.nav.createPlaylist}>
          <IconButton
            className={styles.roundBtn}
            aria-label={ru.nav.createPlaylist}
            onClick={() => setCreateOpen(true)}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </div>

      <nav className={styles.list} aria-label={ru.nav.library}>
        <div className={styles.label}>{ru.nav.library}</div>
        {favorites ? <SidebarItem collection={favorites} onNavigate={onNavigate} /> : null}
        <Link to="/recommendations" className={styles.item} onClick={onNavigate}>
          <span className={styles.icon} aria-hidden="true">
            ✨
          </span>
          <span className={styles.text}>
            <span className={styles.title}>{ru.recommendations.title}</span>
            <span className={styles.sub}>{ru.recommendations.sidebarSub}</span>
          </span>
        </Link>
        {others.map((c) => (
          <SidebarItem key={c.id} collection={c} onNavigate={onNavigate} />
        ))}
      </nav>

      <CreatePlaylistDialog open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
