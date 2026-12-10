import LinearProgress from '@mui/material/LinearProgress';

/** Строка «название — полоса — проценты» для характеристики 0..1 */
export function FeatureBar({ label, value }: { label: string; value: number }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '130px minmax(0, 1fr) 42px', alignItems: 'center', gap: 12, marginBottom: 8, fontSize: 14 }}>
      <span>{label}</span>
      <LinearProgress variant="determinate" value={percent} aria-label={label} sx={{ height: 8, borderRadius: 4 }} />
      <span style={{ textAlign: 'right', opacity: 0.8 }}>{percent}%</span>
    </div>
  );
}
