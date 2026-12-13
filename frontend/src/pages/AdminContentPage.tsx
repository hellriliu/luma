import { useSearchParams } from 'react-router-dom';
import Skeleton from '@mui/material/Skeleton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { AdminNav } from '@/components/admin/AdminNav';
import styles from '@/components/admin/Admin.module.scss';
import { AlbumsTab } from '@/components/admin/AlbumsTab';
import { ArtistsTab } from '@/components/admin/ArtistsTab';
import { TracksTab } from '@/components/admin/TracksTab';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ru } from '@/i18n/ru';
import { listAlbums, listArtists, listTracks } from '@/lib/adminService';

const LIST_LIMIT = 500; // совпадает с лимитом запросов в adminService

type TabKey = 'tracks' | 'artists' | 'albums';
const parseTab = (value: string | null): TabKey => (value === 'artists' || value === 'albums' ? value : 'tracks');

/** Модерация контента: треки, исполнители, альбомы (вкладки; ?tab= сохраняется в адресе) */
export function AdminContentPage() {
  const [params, setParams] = useSearchParams();
  const tab = parseTab(params.get('tab'));

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [tracks, artists, albums] = await Promise.all([listTracks(), listArtists(), listAlbums()]);
    return { tracks, artists, albums };
  }, []);

  return (
    <div className={styles.page}>
      <PageMeta title={ru.admin.nav.content} />
      <h1 className={styles.title}>{ru.admin.title}</h1>
      <AdminNav />

      <div className={styles.block}>
        <Tabs value={tab} onChange={(_, next: TabKey) => setParams({ tab: next }, { replace: true })} sx={{ mb: 2 }}>
          <Tab value="tracks" label={ru.admin.tabs.tracks} />
          <Tab value="artists" label={ru.admin.tabs.artists} />
          <Tab value="albums" label={ru.admin.tabs.albums} />
        </Tabs>

        {data === null && loading ? (
          <Skeleton variant="rounded" height={320} aria-busy="true" />
        ) : data === null ? (
          <LoadError message={error ?? ru.admin.common.loadFailed} onRetry={reload} />
        ) : tab === 'tracks' ? (
          <TracksTab tracks={data.tracks} artists={data.artists} albums={data.albums} limit={LIST_LIMIT} onChanged={reload} />
        ) : tab === 'artists' ? (
          <ArtistsTab artists={data.artists} tracks={data.tracks} albums={data.albums} limit={LIST_LIMIT} onChanged={reload} />
        ) : (
          <AlbumsTab albums={data.albums} artists={data.artists} tracks={data.tracks} limit={LIST_LIMIT} onChanged={reload} />
        )}
      </div>
    </div>
  );
}
