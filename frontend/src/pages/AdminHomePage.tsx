import { Link } from 'react-router-dom';
import { AdminNav } from '@/components/admin/AdminNav';
import styles from '@/components/admin/Admin.module.scss';
import { PageMeta } from '@/components/common/PageMeta';
import { ru } from '@/i18n/ru';

const TILES: ReadonlyArray<{ to: string; icon: string; title: string; text: string }> = [
  { to: '/admin/tracks', icon: '🎼', title: ru.admin.nav.content, text: ru.admin.home.contentText },
  { to: '/admin/users', icon: '👥', title: ru.admin.nav.users, text: ru.admin.home.usersText },
  { to: '/admin/monitoring', icon: '📊', title: ru.admin.nav.monitoring, text: ru.admin.home.monitoringText },
];

/** Обзор админ-панели: переходы по разделам */
export function AdminHomePage() {
  return (
    <div className={styles.page}>
      <PageMeta title={ru.admin.title} />
      <h1 className={styles.title}>{ru.admin.title}</h1>
      <AdminNav />
      <div className={styles.tiles}>
        {TILES.map((tile) => (
          <Link key={tile.to} to={tile.to} className={styles.tile}>
            <div className={styles.tileIcon} aria-hidden="true">
              {tile.icon}
            </div>
            <div className={styles.tileTitle}>{tile.title}</div>
            <div className={styles.muted}>{tile.text}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
