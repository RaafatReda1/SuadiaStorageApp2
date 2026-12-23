import { AlertTriangle, Layers, PackageCheck, Scissors } from 'lucide-react';
import type { DashboardSummary } from '../../../../shared/types/reports';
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
  return (
    <div className={styles.bento}>
      <HeroValueCard value={summary.totalInventoryValue} wholeBoards={summary.totalWholeBoards} partialPieces={summary.totalPartialPieces} skuCount={summary.totalSkus} />
      <div className={styles.side}>
        <KpiCard label="إجمالي الأصناف" value={summary.totalSkus} icon={<Layers size={17} />} accent="info" hint="عرض الدليل الكامل" onClick={() => onJump('catalog')} />
        <KpiCard label="الألواح الكاملة" value={summary.totalWholeBoards} icon={<PackageCheck size={17} />} accent="ok" hint="جاهزة للصرف أو القص" onClick={() => onJump('explorer')} />
        <KpiCard label="البواقي المقصوصة" value={summary.totalPartialPieces} icon={<Scissors size={17} />} accent="lime" hint="قطع جزئية قابلة للاستخدام" onClick={() => onJump('explorer')} />
        <KpiCard label="تنبيهات إعادة الطلب" value={alerts} icon={<AlertTriangle size={17} />} accent={alerts > 0 ? 'warn' : 'ok'} hint={alerts > 0 ? 'تحتاج توريد عاجل' : 'الرصيد ممتاز'} onClick={() => onJump('reports')} />
      </div>
    </div>
  );
}
