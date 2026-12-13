import { useCallback, type KeyboardEvent } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Outlet, useLocation } from 'react-router-dom';
import Drawer from '@mui/material/Drawer';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { ErrorFallback } from '@/components/common/ErrorFallback';
import { reportClientError } from '@/lib/errorReporting';
import { PlayerBar } from '@/components/player/PlayerBar';
import { useResizablePanel } from '@/hooks/useResizablePanel';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setLeftDrawer,
  setLeftWidth,
  setRightDrawer,
  setRightWidth,
} from '@/store/uiSlice';
import { layoutSizes } from '@/theme/palette';
import { ru } from '@/i18n/ru';
import styles from './AppShell.module.scss';
import { MobileNav } from './MobileNav';
import { QueuePanel } from './QueuePanel';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

/** Контент центральной области с перехватом ошибок отрисовки страницы */
function PageOutlet() {
  const { pathname } = useLocation();
  const uid = useAppSelector((s) => s.auth.user?.uid ?? null);
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      resetKeys={[pathname]}
      onError={(error) => {
        if (uid !== null) reportClientError(uid, error, pathname); // попадает в админ-мониторинг
      }}
    >
      <Outlet />
    </ErrorBoundary>
  );
}

const KEY_STEP = 10;

function DesktopShell() {
  const dispatch = useAppDispatch();
  const leftWidth = useAppSelector((s) => s.ui.leftWidth);
  const rightWidth = useAppSelector((s) => s.ui.rightWidth);

  const changeLeft = useCallback((w: number) => dispatch(setLeftWidth(w)), [dispatch]);
  const changeRight = useCallback((w: number) => dispatch(setRightWidth(w)), [dispatch]);

  const onLeftPointerDown = useResizablePanel({ width: leftWidth, onChange: changeLeft, direction: 1 });
  const onRightPointerDown = useResizablePanel({ width: rightWidth, onChange: changeRight, direction: -1 });

  // Доступность: ресайз стрелками клавиатуры
  const onLeftKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'ArrowRight') changeLeft(leftWidth + KEY_STEP);
    if (e.key === 'ArrowLeft') changeLeft(leftWidth - KEY_STEP);
  };
  const onRightKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'ArrowLeft') changeRight(rightWidth + KEY_STEP);
    if (e.key === 'ArrowRight') changeRight(rightWidth - KEY_STEP);
  };

  return (
    <div
      className={styles.shell}
      style={{
        gridTemplateColumns: `${leftWidth}px ${layoutSizes.handleWidth}px minmax(0, 1fr) ${layoutSizes.handleWidth}px ${rightWidth}px`,
      }}
    >
      <aside className={styles.sidebar} aria-label={ru.nav.library}>
        <Sidebar />
      </aside>
      <div
        className={`${styles.handle} ${styles.handleLeft}`}
        role="separator"
        aria-orientation="vertical"
        aria-valuemin={layoutSizes.panelMin}
        aria-valuemax={layoutSizes.panelMax}
        aria-valuenow={leftWidth}
        aria-label={ru.nav.library}
        tabIndex={0}
        onPointerDown={onLeftPointerDown}
        onKeyDown={onLeftKey}
      />
      <main className={styles.center}>
        <TopBar />
        <div className={styles.content}>
          <PageOutlet />
        </div>
      </main>
      <div
        className={`${styles.handle} ${styles.handleRight}`}
        role="separator"
        aria-orientation="vertical"
        aria-valuemin={layoutSizes.panelMin}
        aria-valuemax={layoutSizes.panelMax}
        aria-valuenow={rightWidth}
        aria-label={ru.queue.title}
        tabIndex={0}
        onPointerDown={onRightPointerDown}
        onKeyDown={onRightKey}
      />
      <aside className={styles.queue} aria-label={ru.queue.title}>
        <QueuePanel />
      </aside>
      <footer className={styles.player}>
        <PlayerBar />
      </footer>
    </div>
  );
}

const drawerSx = { '& .MuiDrawer-paper': { width: 'min(85vw, 320px)' } } as const;

function MobileShell() {
  const dispatch = useAppDispatch();
  const leftOpen = useAppSelector((s) => s.ui.leftDrawerOpen);
  const rightOpen = useAppSelector((s) => s.ui.rightDrawerOpen);

  return (
    <div className={styles.mobileShell}>
      <main className={styles.mobileMain}>
        <TopBar />
        <div className={styles.mobileContent}>
          <PageOutlet />
        </div>
      </main>
      <footer className={styles.mobilePlayer}>
        <PlayerBar />
      </footer>
      <nav className={styles.mobileNav}>
        <MobileNav />
      </nav>

      {/* Боковые панели на мобильных — выдвижные drawer’ы */}
      <Drawer anchor="left" open={leftOpen} onClose={() => dispatch(setLeftDrawer(false))} sx={drawerSx}>
        <Sidebar onNavigate={() => dispatch(setLeftDrawer(false))} />
      </Drawer>
      <Drawer anchor="right" open={rightOpen} onClose={() => dispatch(setRightDrawer(false))} sx={drawerSx}>
        <QueuePanel />
      </Drawer>
    </div>
  );
}

/** Каркас приложения: ПК — 4 зоны с ресайзом, мобильные — нижняя навигация и drawer’ы */
export function AppShell() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
  return isMobile ? <MobileShell /> : <DesktopShell />;
}
