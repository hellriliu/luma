import { useState } from 'react';
import { useSnackbar } from 'notistack';
import RefreshIcon from '@mui/icons-material/Refresh';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { AdminNav } from '@/components/admin/AdminNav';
import styles from '@/components/admin/Admin.module.scss';
import { PageMeta } from '@/components/common/PageMeta';
import { useAsyncData } from '@/hooks/useAsyncData';
import { ru } from '@/i18n/ru';
import { listRecentErrors } from '@/lib/adminService';
import { fetchMonitoring, runClustering, type ClusterRunData } from '@/lib/analyticsApi';

const timeFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className={styles.stat}>
      <div className={styles.statValue}>{value}</div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  );
}

/** Мониторинг: счётчики платформы (через API), последние ошибки клиентов, запуск K-Means */
export function AdminMonitoringPage() {
  const { enqueueSnackbar } = useSnackbar();
  const counters = useAsyncData(fetchMonitoring, []);
  const errors = useAsyncData(() => listRecentErrors(), []);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ClusterRunData | null>(null);

  const refresh = (): void => {
    counters.reload();
    errors.reload();
  };

  const handleCluster = async (): Promise<void> => {
    setRunning(true);
    setResult(null);
    try {
      setResult(await runClustering());
      enqueueSnackbar(ru.admin.monitoring.clusterDone, { variant: 'success' });
      counters.reload();
    } catch {
      enqueueSnackbar(ru.admin.monitoring.clusterFailed, { variant: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const clusterLine = (k: number | null, silhouette: number | null, count: number): string =>
    k === null ? ru.admin.monitoring.clusterNotEnough : `${ru.admin.monitoring.clusterK(k, silhouette)} · ${count}`;

  return (
    <div className={styles.page}>
      <PageMeta title={ru.admin.nav.monitoring} />
      <h1 className={styles.title}>{ru.admin.title}</h1>
      <AdminNav />

      <div className={styles.block}>
        <div className={styles.toolbar}>
          <span className={styles.grow} />
          <Button startIcon={<RefreshIcon />} onClick={refresh}>
            {ru.admin.monitoring.refresh}
          </Button>
        </div>

        {counters.data === null && counters.loading ? (
          <Skeleton variant="rounded" height={90} aria-busy="true" />
        ) : counters.data === null ? (
          <Alert severity="warning">{ru.admin.monitoring.apiUnavailable}</Alert>
        ) : (
          <div className={styles.stats}>
            <Stat value={counters.data.users} label={ru.admin.monitoring.users} />
            <Stat value={counters.data.tracks} label={ru.admin.monitoring.tracks} />
            <Stat value={counters.data.listens} label={ru.admin.monitoring.listens} />
            <Stat value={counters.data.listensLast24h} label={ru.admin.monitoring.listens24} />
            <Stat value={counters.data.errorsLast24h} label={ru.admin.monitoring.errors24} />
          </div>
        )}
      </div>

      <div className={styles.block}>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{ru.admin.monitoring.clusterTitle}</h2>
          <p className={styles.muted}>{ru.admin.monitoring.clusterText}</p>
          <Button variant="contained" onClick={() => void handleCluster()} disabled={running} sx={{ mt: 1 }}>
            {running ? ru.admin.monitoring.clusterRunning : ru.admin.monitoring.clusterRun}
          </Button>
          {result !== null ? (
            <ul style={{ margin: '12px 0 0', paddingLeft: 20 }}>
              <li>
                {ru.admin.monitoring.clusterTracks}: {clusterLine(result.tracksK, result.tracksSilhouette, result.tracksClustered)}
              </li>
              <li>
                {ru.admin.monitoring.clusterUsers}: {clusterLine(result.usersK, result.usersSilhouette, result.usersClustered)}
              </li>
              <li>
                {ru.admin.monitoring.clusterProfiles}: {result.profilesRebuilt}
              </li>
            </ul>
          ) : null}
        </div>
      </div>

      <div className={styles.block}>
        <h2 className={styles.cardTitle}>{ru.admin.monitoring.recentErrors}</h2>
        {errors.data === null && errors.loading ? (
          <Skeleton variant="rounded" height={120} aria-busy="true" />
        ) : errors.data === null ? (
          <Alert severity="warning">{errors.error ?? ru.admin.common.loadFailed}</Alert>
        ) : errors.data.length === 0 ? (
          <p className={styles.muted}>{ru.admin.monitoring.noErrors}</p>
        ) : (
          <div className={styles.tableWrap}>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>{ru.admin.monitoring.time}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{ru.admin.monitoring.route}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{ru.admin.monitoring.message}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>{ru.admin.monitoring.user}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {errors.data.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{e.createdAtMs > 0 ? timeFormat.format(e.createdAtMs) : '—'}</TableCell>
                      <TableCell className={styles.mono}>{e.route}</TableCell>
                      <TableCell className={styles.mono}>{e.message}</TableCell>
                      <TableCell className={styles.mono}>{e.userId.slice(0, 8)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        )}
      </div>
    </div>
  );
}
