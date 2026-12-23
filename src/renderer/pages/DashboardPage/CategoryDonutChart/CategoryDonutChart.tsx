import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { CategorySummaryRow } from '../../../../shared/types/reports';
import { ChartTooltip } from '../../../components/charts/ChartTooltip/ChartTooltip';
import { Card } from '../../../components/common/Card/Card';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { CATEGORY_PALETTE } from '../../../utils/chartColors';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import styles from './CategoryDonutChart.module.css';

type DonutMetric = 'cost' | 'sell' | 'boards';

export function CategoryDonutChart({ rows }: { rows: CategorySummaryRow[] }) {
  const [metric, setMetric] = useState<DonutMetric>('cost');
  const getVal = (r: CategorySummaryRow) => metric === 'cost' ? (r.inventoryValue ?? 0) : metric === 'sell' ? (r.sellingValue ?? r.inventoryValue ?? 0) : (r.wholeBoards ?? 0);
  const rawTotal = rows.reduce((s, r) => s + getVal(r), 0);
  const safeTotal = Math.max(1, rawTotal);
  const data = rows.map((r) => ({ name: r.categoryName, value: getVal(r) }));
  const fmt = (v: number) => (metric === 'boards' ? `${formatCompactNumber(v)} لوح` : formatCompactCurrency(v));
  const opts: Array<{ id: DonutMetric; label: string }> = [{ id: 'cost', label: 'بالتكلفة' }, { id: 'sell', label: 'بالبيع' }, { id: 'boards', label: 'الألواح' }];
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div className={styles.titleRow}><h3 className={styles.title}>توزيع المخزون حسب الفئة</h3><InfoTooltip {...CARD_HELP.categoryDonut} /></div>
        <div className={styles.seg}>{opts.map((o) => <button key={o.id} type="button" className={`${styles.btn} ${metric === o.id ? styles.active : ''}`} onClick={() => setMetric(o.id)}>{o.label}</button>)}</div>
      </div>
      <div className={styles.body}>
        <div className={styles.donut} dir="ltr">
          <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3}>{data.map((_, i) => <Cell key={i} fill={CATEGORY_PALETTE[i % CATEGORY_PALETTE.length]} />)}</Pie><Tooltip content={<ChartTooltip currency={metric !== 'boards'} />} /></PieChart></ResponsiveContainer>
          <span className={`${styles.center} num`}>{fmt(rawTotal)}</span>
        </div>
        <div className={styles.legend}>
          {data.map((d, i) => (
            <div key={d.name} className={styles.lRow}>
              <span className={styles.dot} style={{ background: CATEGORY_PALETTE[i % CATEGORY_PALETTE.length] }} />
              <span className={styles.lName}>{d.name}</span>
              <span className={styles.lPct}>{Math.round((d.value / safeTotal) * 100)}%</span>
              <strong className={`${styles.lVal} num`}>{fmt(d.value)}</strong>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
