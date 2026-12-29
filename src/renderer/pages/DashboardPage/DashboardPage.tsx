import { useMemo, useRef } from 'react';
import { BarChart3, Package, TrendingUp, Zap } from 'lucide-react';
import type { BoardWithStock } from '../../../shared/types/inventory';
import type { OperationTarget } from '../../../shared/types/movements';
import type { DashboardSummary, InquiryFilter } from '../../../shared/types/reports';
import { ChartPeriodControls } from '../../components/charts/ChartPeriodControls/ChartPeriodControls';
import { useChartPeriod } from '../../hooks/useChartPeriod';
import { useDashboardEntrance } from '../../hooks/useDashboardEntrance';
import { summarizeFinancialPeriod } from '../../utils/aggregateChartSeries';
import type { AppPageId } from '../../utils/rolePermissions';
import { ArabicInquiryBar } from './ArabicInquiryBar/ArabicInquiryBar';
import { CashflowChart } from './CashflowChart/CashflowChart';
import { CategoryDonutChart } from './CategoryDonutChart/CategoryDonutChart';
import { FinancialStrip } from './FinancialStrip/FinancialStrip';
import { KpiGrid } from './KpiGrid/KpiGrid';
import { LowStockAlerts } from './LowStockAlerts/LowStockAlerts';
import { ProfitByBoardChart } from './ProfitByBoardChart/ProfitByBoardChart';
import { QuickActionsStrip } from './QuickActionsStrip/QuickActionsStrip';
import { RecentMovements } from './RecentMovements/RecentMovements';
import { SectionHeader } from './SectionHeader/SectionHeader';
import { StockFlowChart } from './StockFlowChart/StockFlowChart';
import styles from './DashboardPage.module.css';

interface DashboardPageProps {
  summary: DashboardSummary | null; boards: BoardWithStock[]; entranceReady?: boolean; onInquiry: (f: InquiryFilter) => void;
  onInspectBoard: (b: BoardWithStock) => void; onJump: (p: AppPageId) => void; onInspectOp?: (op: OperationTarget) => void;
}
export function DashboardPage({ summary, boards, entranceReady = true, onInquiry, onInspectBoard, onJump, onInspectOp }: DashboardPageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const gp = useChartPeriod();
  const finSummary = useMemo(() => {
    if (!summary) return null;
    if (gp.period.range === 'all') return summary;
    return { ...summary, ...summarizeFinancialPeriod(summary.cashflowSeries ?? [], summary.boardSalesEvents ?? [], gp.period) };
  }, [summary, gp.period]);
  useDashboardEntrance(rootRef, Boolean(entranceReady && summary && finSummary));
  if (!summary || !finSummary) return <p className={styles.loading}>جاري تحميل مؤشرات المخزون...</p>;
  return (
    <div ref={rootRef} className={styles.page}>
      <div data-dash-search><ArabicInquiryBar boards={boards} summary={summary} onSearch={onInquiry} onInspectBoard={onInspectBoard} onInspectOp={onInspectOp} /></div>
      <section className={styles.section}><div data-dash-head><SectionHeader icon={<Package size={17} />} title="نظرة عامة على المخزون" subtitle="قيمة الألواح المتوفرة والأرصدة الجاهزة والبواقي وتنبيهات التوريد" tone="lime" badge={`${summary.totalSkus} صنف`} /></div><KpiGrid summary={summary} onJump={onJump} /></section>
      <section className={styles.section} data-dash-section data-tour="dash-finance"><div className={styles.finHead}><SectionHeader icon={<TrendingUp size={17} />} title="الأداء المالي والتدفق النقدي" subtitle="تحكم بالفترة الزمنية والتجميع (أيام / أسابيع / أشهر / سنوات) للوحة كاملة أو لكل رسم" tone="ok" badge={`هامش ${finSummary.profitMarginPct}%`} /><ChartPeriodControls granularity={gp.period.granularity} onGranularity={gp.setGranularity} range={gp.period.range} onRange={gp.setRange} fromDate={gp.period.fromDate} toDate={gp.period.toDate} onFromDate={gp.setFromDate} onToDate={gp.setToDate} /></div>
        <FinancialStrip summary={finSummary} />
        <CashflowChart data={summary.cashflowSeries} globalPeriod={gp.period} />
      </section>
      <section className={styles.section} data-dash-section><SectionHeader icon={<BarChart3 size={17} />} title="تحليلات الحركة والربحية والتنبيهات" subtitle="توازن الوارد والمنصرف وتوزيع القيمة والأصناف الأعلى أداءً" tone="info" /><div className={styles.split}><StockFlowChart data={summary.cashflowSeries ?? []} globalPeriod={gp.period} /><CategoryDonutChart rows={summary.categorySummary ?? []} /></div><div className={styles.split}><ProfitByBoardChart events={summary.boardSalesEvents} fallbackRows={summary.topBoardsProfit} globalPeriod={gp.period} /><LowStockAlerts boards={summary.lowStockBoards ?? []} onInspect={onInspectBoard} /></div></section>
      <section className={styles.section} data-dash-section data-tour="dash-recent"><SectionHeader icon={<Zap size={17} />} title="التشغيل والمتابعة السريعة" subtitle="اختصارات المهام اليومية وآخر حركات المستودع — اضغط على أي عملية للمعاينة والتعديل" tone="warn" /><QuickActionsStrip onJump={onJump} /><RecentMovements recentIn={summary.recentIn} recentOut={summary.recentOut} onInspectOp={onInspectOp} /></section>
    </div>
  );
}
