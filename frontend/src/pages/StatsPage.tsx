import { useEffect, useMemo } from 'react';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { ActivityChart } from '@/components/charts/ActivityChart';
import { ArtistsChart } from '@/components/charts/ArtistsChart';
import { GenreChart } from '@/components/charts/GenreChart';
import { Heatmap } from '@/components/charts/Heatmap';
import { LoadError } from '@/components/common/LoadError';
import { PageMeta } from '@/components/common/PageMeta';
import { ru } from '@/i18n/ru';
import { genreLabel } from '@/lib/genres';
import { presetRange, validateRange } from '@/lib/period';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { loadStats, selectCustomRange, selectPreset, type PeriodPreset } from '@/store/statsSlice';
import styles from './StatsPage.module.scss';

const PRESETS: ReadonlyArray<{ value: Exclude<PeriodPreset, 'custom'>; label: string; days: number }> = [
  { value: '7', label: ru.stats.last7, days: 7 },
  { value: '30', label: ru.stats.last30, days: 30 },
  { value: '90', label: ru.stats.last90, days: 90 },
  { value: '365', label: ru.stats.lastYear, days: 365 },
];

/** Статистика прослушиваний: жанры, исполнители, активность по дням и часам, фильтр по периоду */
export function StatsPage() {
  const dispatch = useAppDispatch();
  const { preset, from, to, status, error, genres, artists, activity } = useAppSelector((state) => state.stats);

  const rangeError = validateRange(from, to);

  // Перестроение графиков при смене периода (параллельные запросы, таймаут 20 с)
  useEffect(() => {
    if (validateRange(from, to) === null) void dispatch(loadStats({ from, to }));
  }, [from, to, dispatch]);

  const totals = useMemo(
    () => ({
      listens: activity.byDay.reduce((sum, d) => sum + d.listens, 0),
      minutes: Math.round(activity.byDay.reduce((sum, d) => sum + d.minutes, 0)),
    }),
    [activity.byDay],
  );

  const handlePreset = (_: unknown, value: PeriodPreset | null): void => {
    if (value === null) return;
    if (value === 'custom') {
      dispatch(selectCustomRange({ from, to }));
      return;
    }
    const days = PRESETS.find((p) => p.value === value)?.days ?? 30;
    dispatch(selectPreset({ preset: value, ...presetRange(days, new Date()) }));
  };

  const loading = status === 'idle' || status === 'loading';
  const hasData = totals.listens > 0;

  let body;
  if (rangeError !== null) {
    body = <Alert severity="warning" sx={{ mx: 1 }}>{ru.stats.invalidRange}</Alert>;
  } else if (status === 'error') {
    body = <LoadError message={error ?? ru.stats.error} onRetry={() => void dispatch(loadStats({ from, to }))} />;
  } else if (loading && !hasData) {
    body = (
      <div className={styles.charts} aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} variant="rounded" height={300} />
        ))}
      </div>
    );
  } else if (!hasData) {
    body = <div className={styles.message}>{ru.stats.empty}</div>;
  } else {
    const topGenre = genres[0];
    const topArtist = artists[0];
    body = (
      <div className={loading ? styles.stale : undefined}>
        <div className={styles.summary}>
          <Stat value={String(totals.listens)} label={ru.stats.totalListens} />
          <Stat value={String(totals.minutes)} label={ru.stats.totalMinutes} />
          <Stat value={topGenre ? genreLabel(topGenre.genre) : '—'} label={ru.stats.topGenre} />
          <Stat value={topArtist ? topArtist.artistName : '—'} label={ru.stats.topArtist} />
        </div>
        <div className={styles.charts}>
          <GenreChart data={genres} />
          <ArtistsChart data={artists} />
          <div className={styles.wide}>
            <ActivityChart data={activity.byDay} />
          </div>
          <div className={styles.wide}>
            <Heatmap data={activity.heatmap} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageMeta title={ru.stats.title} />
      <h1 className={styles.title}>{ru.stats.title}</h1>

      <div className={styles.controls}>
        <ToggleButtonGroup size="small" exclusive value={preset} onChange={handlePreset} aria-label={ru.stats.period}>
          {PRESETS.map((p) => (
            <ToggleButton key={p.value} value={p.value}>
              {p.label}
            </ToggleButton>
          ))}
          <ToggleButton value="custom">{ru.stats.custom}</ToggleButton>
        </ToggleButtonGroup>
        {preset === 'custom' ? (
          <>
            <TextField
              type="date"
              size="small"
              label={ru.stats.from}
              value={from}
              onChange={(e) => dispatch(selectCustomRange({ from: e.target.value, to }))}
              slotProps={{ inputLabel: { shrink: true } }}
              error={rangeError !== null}
            />
            <TextField
              type="date"
              size="small"
              label={ru.stats.to}
              value={to}
              onChange={(e) => dispatch(selectCustomRange({ from, to: e.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
              error={rangeError !== null}
            />
          </>
        ) : null}
      </div>

      {body}
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className={styles.stat}>
      <div className={styles.statValue}>{value}</div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  );
}
