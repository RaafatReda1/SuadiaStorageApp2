import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { BoardProfitRow, BoardSaleEvent } from '../../../../shared/types/reports';
import { ChartPeriodControls } from '../../../components/charts/ChartPeriodControls/ChartPeriodControls';
import { ChartTooltip } from '../../../components/charts/ChartTooltip/ChartTooltip';
import { Card } from '../../../components/common/Card/Card';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { useChartPeriod } from '../../../hooks/useChartPeriod';
import { aggregateBoardProfits, type ChartPeriodState } from '../../../utils/aggregateChartSeries';
import { CHART_COLORS, CHART_TICK_STYLE } from '../../../utils/chartColors';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import { formatCompactNumber } from '../../../utils/formatCompactNumber';
import styles from './ProfitByBoardChart.module.css';

interface ProfitByBoardChartProps { events?: BoardSaleEvent[]; fallbackRows?: BoardProfitRow[]; globalPeriod?: ChartPeriodState; }

export function ProfitByBoardChart({ events, fallbackRows, globalPeriod }: ProfitByBoardChartProps) {
  const { period, setRange, setFromDate, setToDate } = useChartPeriod(globalPeriod);
  const rows = useMemo(() => (Array.isArray(events) && events.length > 0 ? aggregateBoardProfits(events, period.range, period.fromDate, period.toDate) : fallbackRows ?? []), [events, fallbackRows, period.range, period.fromDate, period.toDate]);
  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div className={styles.titleRow}><h3 className={styles.title}>الأصناف الأعلى إيراداً وربحاً</h3><InfoTooltip {...CARD_HELP.profitByBoard} /></div>
        <ChartPeriodControls compact range={period.range} onRange={setRange} fromDate={period.fromDate} toDate={period.toDate} onFromDate={setFromDate} onToDate={setToDate} />
      </div>
      <div className={styles.chart} dir="ltr">
        <ResponsiveContainer width="100%" height={245}>
          <BarChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
            <XAxis dataKey="skuCode" reversed tick={CHART_TICK_STYLE} />
            <YAxis orientation="right" tick={CHART_TICK_STYLE} tickFormatter={(v) => formatCompactNumber(Number(v))} />
            <Tooltip content={<ChartTooltip currency />} />
            <Legend wrapperStyle={{ fontFamily: 'IBM Plex Sans Arabic, sans-serif', fontSize: 12 }} />
            <Bar dataKey="revenue" name="الإيرادات" fill={CHART_COLORS.lime} radius={[6, 6, 0, 0]} />
            <Bar dataKey="profit" name="الربح التقديري" fill={CHART_COLORS.emerald} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
