import type { ReportKpi } from '../../../../shared/types/reports';
import styles from './ReportKpiStrip.module.css';

export function ReportKpiStrip({ kpis }: { kpis: ReportKpi[] }) {
  return (
    <div className={styles.grid}>
      {kpis.map((k) => (
        <div key={k.labelAr} className={`${styles.card} ${styles[k.tone ?? 'neutral']}`}>
          <span className={styles.label}>{k.labelAr}</span>
          <strong className={styles.val}>{k.valueAr}</strong>
        </div>
      ))}
    </div>
  );
}
