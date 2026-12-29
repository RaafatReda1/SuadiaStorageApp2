import type { ReportPayload } from '../../../../shared/types/reports';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import styles from './ReportPreviewTable.module.css';

export function ReportPreviewTable({ report }: { report: ReportPayload | null }) {
  if (!report) return null;
  const toneFor = (text: string) =>
    text.includes('نفذ') ? 'err' : text.includes('منخفض') || text.includes('ورشة') ? 'warn' : text.includes('قص') || text.includes('بالمتر') ? 'info' : 'ok';
  const fmt = (val: string | number | null | undefined, type?: string) => {
    if (type === 'status') return <Badge tone={toneFor(String(val ?? ''))}>{String(val ?? '—')}</Badge>;
    if (type === 'currency' && typeof val === 'number') return formatCompactCurrency(val);
    return val === null || val === undefined || val === '' ? '—' : String(val);
  };
  return (
    <Card className={styles.card}>
      <div className={styles.head}><h3 className={styles.title}>{report.titleAr}</h3><span className={styles.sub}>{report.subtitleAr}</span></div>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead><tr>{report.columns.map((c) => <th key={c.key}>{c.labelAr}</th>)}</tr></thead>
          <tbody>
            {report.rows.map((r, i) => {
              const t = report.rowMeta?.[i]?.tone;
              return <tr key={i} className={t === 'err' ? styles.rowErr : t === 'warn' ? styles.rowWarn : ''}>{report.columns.map((c) => <td key={c.key}>{fmt(r[c.key], c.type)}</td>)}</tr>;
            })}
            {report.totals && <tr className={styles.totals}>{report.columns.map((c) => <td key={c.key}>{c.type === 'status' ? '' : fmt(report.totals?.[c.key], c.type)}</td>)}</tr>}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
