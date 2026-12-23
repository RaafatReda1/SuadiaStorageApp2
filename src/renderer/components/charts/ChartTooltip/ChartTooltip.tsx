import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import styles from './ChartTooltip.module.css';

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: TooltipEntry[];
  currency?: boolean;
}

export function ChartTooltip({ active, label, payload, currency = true }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className={styles.box} dir="rtl">
      {label && <div className={styles.head}>{label}</div>}
      {payload.map((entry, idx) => {
        const n = Number(entry.value ?? 0);
        const text = currency ? formatCompactCurrency(n) : formatCompactNumber(n);
        return (
          <div key={idx} className={styles.row}>
            <span className={styles.dot} style={{ background: entry.color }} />
            <span className={styles.name}>{entry.name}</span>
            <strong className={`${styles.val} num`}>{text}</strong>
          </div>
        );
      })}
    </div>
  );
}
