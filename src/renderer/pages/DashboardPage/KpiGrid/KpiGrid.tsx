import { AlertTriangle, Layers, PackageCheck, Scissors } from 'lucide-react';
import type { DashboardSummary } from '../../../../shared/types/reports';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import type { AppPageId } from '../../../utils/rolePermissions';
import { HeroValueCard } from '../HeroValueCard/HeroValueCard';
import { KpiCard } from '../KpiCard/KpiCard';
import styles from './KpiGrid.module.css';

interface KpiGridProps {
  summary: DashboardSummary;
  onJump: (page: AppPageId) => void;
}

export function KpiGrid({ summary, onJump }: KpiGridProps) {
  const alerts = summary.lowStockCount + summary.outOfStockCount;
  const alertTone = summary.outOfStockCount > 0 ? 'err' : alerts > 0 ? 'warn' : 'ok';
  const alertTag = summary.outOfStockCount > 0 ? 'نفذت أصناف' : alerts > 0 ? 'توريد عاجل' : 'مستقر';
  return (
    <div className={styles.bento} data-dash-bento>
      <HeroValueCard value={summary.totalInventoryValue ?? 0} sellingValue={summary.totalInventorySellingValue ?? 0} predictedProfit={summary.predictedInventoryProfit ?? 0} predictedMarginPct={summary.predictedInventoryMarginPct ?? 0} wholeBoards={summary.totalWholeBoards ?? 0} partialPieces={summary.totalPartialPieces ?? 0} skuCount={summary.totalSkus ?? 0} />
      <div className={styles.side} data-dash-kpis>
        <KpiCard label="إجمالي الأصناف" value={summary.totalSkus} icon={<Layers size={17} />} accent="info" statusTag="نشط" help={CARD_HELP.skus} hint="عرض الدليل الكامل" onClick={() => onJump('catalog')} />
        <KpiCard label="الألواح الكاملة" value={summary.totalWholeBoards} icon={<PackageCheck size={17} />} accent="ok" statusTag="جاهز" help={CARD_HELP.wholeBoards} hint="جاهزة للصرف أو القص" onClick={() => onJump('explorer')} />
        <KpiCard label="البواقي المقصوصة" value={summary.totalPartialPieces} icon={<Scissors size={17} />} accent={summary.totalPartialPieces > 0 ? 'lime' : 'info'} statusTag={summary.totalPartialPieces > 0 ? 'متاح للقص' : 'لا بواقي'} help={CARD_HELP.partials} hint="قطع جزئية قابلة للاستخدام" onClick={() => onJump('explorer')} />
        <KpiCard label="تنبيهات إعادة الطلب" value={alerts} icon={<AlertTriangle size={17} />} accent={alertTone} statusTag={alertTag} help={CARD_HELP.alerts} hint={alerts > 0 ? `${summary.lowStockCount} منخفض • ${summary.outOfStockCount} نافذ` : 'الرصيد ممتاز'} onClick={() => onJump('reports')} />
      </div>
    </div>
  );
}
