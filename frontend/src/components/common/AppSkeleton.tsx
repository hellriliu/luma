import Skeleton from '@mui/material/Skeleton';
import styles from './AppSkeleton.module.scss';

/** Каркас приложения, пока грузится клиентский бандл (fallback next/dynamic) */
export function AppSkeleton() {
  return (
    <div className={styles.shell} aria-busy="true">
      <aside className={styles.panel}>
        <Skeleton variant="rounded" height={32} sx={{ mb: 2 }} />
        <Skeleton variant="rounded" height={40} sx={{ mb: 1 }} />
        <Skeleton variant="rounded" height={40} />
      </aside>
      <main className={styles.center}>
        <Skeleton variant="rounded" height={40} width="60%" sx={{ mx: 'auto', mb: 3 }} />
        <Skeleton variant="rounded" height={180} />
      </main>
      <aside className={styles.panel}>
        <Skeleton variant="rounded" height={32} />
      </aside>
      <footer className={styles.player} />
    </div>
  );
}
