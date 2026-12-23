import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CashflowPoint } from '../../../../shared/types/reports';
import { ChartPeriodControls } from '../../../components/charts/ChartPeriodControls/ChartPeriodControls';
import { ChartTooltip } from '../../../components/charts/ChartTooltip/ChartTooltip';
import { Card } from '../../../components/common/Card/Card';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { useChartPeriod } from '../../../hooks/useChartPeriod';
import { aggregateCashflowSeries, type ChartPeriodState } from '../../../utils/aggregateChartSeries';
import { CHART_COLORS, CHART_TICK_STYLE } from '../../../utils/chartColors';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import styles from './CashflowChart.module.css';

interface CashflowChartProps { data: CashflowPoint[]; globalPeriod?: ChartPeriodState; }

export function CashflowChart({ data, globalPeriod }: CashflowChartProps) {
  const { period, setGranularity, setRange, setFromDate, setToDate } = useChartPeriod(globalPeriod);
  const series = useMemo(() => aggregateCashflowSeries(data, period), [data, period]);
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div className={styles.titleBlock}><div className={styles.titleRow}><h3 className={styles.title}>التدفق النقدي: الإيرادات والمشتريات والأرباح</h3><InfoTooltip {...CARD_HELP.cashflowChart} /></div><span className={styles.sub}>تتبع زمني مباشر لقيمة الوارد والمنصرف وصافي الربح (ر.س)</span></div>
        <ChartPeriodControls compact granularity={period.granularity} onGranularity={setGranularity} range={period.range} onRange={setRange} fromDate={period.fromDate} toDate={period.toDate} onFromDate={setFromDate} onToDate={setToDate} />
      </div>
      <div className={styles.chart} dir="ltr">
        <ResponsiveContainer width="100%" height={270}>
          <AreaChart data={series} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CHART_COLORS.lime} stopOpacity={0.45} /><stop offset="100%" stopColor={CHART_COLORS.lime} stopOpacity={0.02} /></linearGradient>
              <linearGradient id="gIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CHART_COLORS.amber} stopOpacity={0.35} /><stop offset="100%" stopColor={CHART_COLORS.amber} stopOpacity={0.02} /></linearGradient>
              <linearGradient id="gPrf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={CHART_COLORS.emerald} stopOpacity={0.38} /><stop offset="100%" stopColor={CHART_COLORS.emerald} stopOpacity={0.02} /></linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
            <XAxis dataKey="labelAr" reversed tick={CHART_TICK_STYLE} />
            <YAxis orientation="right" tick={CHART_TICK_STYLE} tickFormatter={(v) => formatCompactNumber(Number(v))} />
            <Tooltip content={<ChartTooltip currency />} />
            <Legend wrapperStyle={{ fontFamily: 'IBM Plex Sans Arabic, sans-serif', fontSize: 12 }} />
            <Area type="monotone" dataKey="outValue" name="الإيرادات (مبيعات)" stroke={CHART_COLORS.lime} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 6 }} fill="url(#gRev)" />
            <Area type="monotone" dataKey="inValue" name="المشتريات (وارد)" stroke={CHART_COLORS.amber} strokeWidth={2.2} dot={{ r: 3 }} activeDot={{ r: 5 }} fill="url(#gIn)" />
            <Area type="monotone" dataKey="profit" name="الربح التقديري" stroke={CHART_COLORS.emerald} strokeWidth={2.2} dot={{ r: 3 }} activeDot={{ r: 5 }} fill="url(#gPrf)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
