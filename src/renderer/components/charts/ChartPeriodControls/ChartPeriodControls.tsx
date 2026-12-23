import type { ChartGranularity, ChartRangePreset } from '../../../utils/aggregateChartSeries';
import styles from './ChartPeriodControls.module.css';

interface ChartPeriodControlsProps {
  granularity?: ChartGranularity; onGranularity?: (g: ChartGranularity) => void;
  range: ChartRangePreset; onRange: (r: ChartRangePreset) => void;
  fromDate: string; toDate: string; onFromDate: (v: string) => void; onToDate: (v: string) => void;
  compact?: boolean;
}

const GRAN_OPTS: Array<{ id: ChartGranularity; label: string }> = [
  { id: 'day', label: 'أيام' }, { id: 'week', label: 'أسابيع' }, { id: 'month', label: 'أشهر' }, { id: 'year', label: 'سنوات' },
];
const RANGE_OPTS: Array<{ id: ChartRangePreset; label: string }> = [
  { id: 'all', label: 'الكل' }, { id: '7d', label: '7ي' }, { id: '30d', label: '30ي' },
  { id: '90d', label: '3ش' }, { id: '1y', label: 'سنة' }, { id: 'custom', label: 'مخصص' },
];

export function ChartPeriodControls(p: ChartPeriodControlsProps) {
  return (
    <div className={`${styles.wrap} ${p.compact ? styles.compact : ''}`}>
      {p.onGranularity && (
        <div className={styles.seg} role="group" aria-label="التجميع الزمني">
          {GRAN_OPTS.map((g) => (
            <button key={g.id} type="button" className={`${styles.btn} ${p.granularity === g.id ? styles.active : ''}`} onClick={() => p.onGranularity?.(g.id)}>{g.label}</button>
          ))}
        </div>
      )}
      <div className={styles.seg} role="group" aria-label="الفترة الزمنية">
        {RANGE_OPTS.map((r) => (
          <button key={r.id} type="button" className={`${styles.btn} ${p.range === r.id ? styles.active : ''}`} onClick={() => p.onRange(r.id)}>{r.label}</button>
        ))}
      </div>
      {p.range === 'custom' && (
        <div className={styles.dates}>
          <label className={styles.dLbl}><span>من</span><input type="date" className={styles.dIn} value={p.fromDate} onChange={(e) => p.onFromDate(e.target.value)} /></label>
          <label className={styles.dLbl}><span>إلى</span><input type="date" className={styles.dIn} value={p.toDate} onChange={(e) => p.onToDate(e.target.value)} /></label>
        </div>
      )}
    </div>
  );
}
