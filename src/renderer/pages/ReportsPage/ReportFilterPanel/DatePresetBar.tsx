import styles from './ReportFilterPanel.module.css';

interface DatePresetBarProps {
  fromDate: string;
  toDate: string;
  onChange: (from: string, to: string) => void;
}

function getPresetRange(kind: 'all' | '7d' | 'month' | 'year'): [string, string] {
  if (kind === 'all') return ['', ''];
  const now = new Date();
  const start = kind === 'month'
    ? new Date(now.getFullYear(), now.getMonth(), 1)
    : new Date(now.getTime() - (kind === '7d' ? 7 : 365) * 86400000);
  return [start.toISOString().slice(0, 10), now.toISOString().slice(0, 10)];
}

const PRESETS: { id: 'all' | '7d' | 'month' | 'year'; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: '7d', label: 'آخر 7 أيام' },
  { id: 'month', label: 'هذا الشهر' },
  { id: 'year', label: 'آخر سنة' },
];

export function DatePresetBar({ fromDate, toDate, onChange }: DatePresetBarProps) {
  return (
    <div className={styles.presets}>
      <span className={styles.pLbl}>فترة سريعة:</span>
      {PRESETS.map((pr) => {
        const [f, t] = getPresetRange(pr.id);
        const active = f === fromDate && t === toDate;
        return (
          <button
            key={pr.id}
            type="button"
            className={`${styles.chip} ${active ? styles.chipActive : ''}`}
            onClick={() => onChange(f, t)}
          >
            {pr.label}
          </button>
        );
      })}
    </div>
  );
}
