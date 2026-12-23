import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CashflowPoint } from '../../../../shared/types/reports';
import { ChartPeriodControls } from '../../../components/charts/ChartPeriodControls/ChartPeriodControls';
import { ChartTooltip } from '../../../components/charts/ChartTooltip/ChartTooltip';
import { Card } from '../../../components/common/Card/Card';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { useChartPeriod } from '../../../hooks/useChartPeriod';
import { aggregateCashflowSeries, type ChartPeriodState } from '../../../utils/aggregateChartSeries';
import { CHART_COLORS, CHART_TICK_STYLE } from '../../../utils/chartColors';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import styles from './StockFlowChart.module.css';

interface StockFlowChartProps { data: CashflowPoint[]; globalPeriod?: ChartPeriodState; }

export function StockFlowChart({ data, globalPeriod }: StockFlowChartProps) {
  const { period, setGranularity, setRange, setFromDate, setToDate } = useChartPeriod(globalPeriod);
  const series = useMemo(() => aggregateCashflowSeries(data, period), [data, period]);
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div className={styles.titleRow}><h3 className={styles.title}>حركة الألواح: الوارد مقابل المنصرف</h3><InfoTooltip {...CARD_HELP.stockFlowChart} /></div>
        <ChartPeriodControls compact granularity={period.granularity} onGranularity={setGranularity} range={period.range} onRange={setRange} fromDate={period.fromDate} toDate={period.toDate} onFromDate={setFromDate} onToDate={setToDate} />
      </div>
      <div className={styles.chart} dir="ltr">
        <ResponsiveContainer width="100%" height={245}>
          <BarChart data={series} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
            <XAxis dataKey="labelAr" reversed tick={CHART_TICK_STYLE} />
            <YAxis orientation="right" tick={CHART_TICK_STYLE} />
            <Tooltip content={<ChartTooltip currency={false} />} />
            <Legend wrapperStyle={{ fontFamily: 'IBM Plex Sans Arabic, sans-serif', fontSize: 12 }} />
            <Bar dataKey="inQty" name="الوارد (لوح)" fill={CHART_COLORS.emerald} radius={[6, 6, 0, 0]} />
            <Bar dataKey="outQty" name="المنصرف (لوح)" fill={CHART_COLORS.blue} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
