import { motion } from 'framer-motion';
import type { BoardWithStock } from '../../../shared/types/inventory';
import type { DashboardSummary, InquiryFilter } from '../../../shared/types/reports';
import type { AppPageId } from '../../utils/rolePermissions';
import { ArabicInquiryBar } from './ArabicInquiryBar/ArabicInquiryBar';
import { CategoryChart } from './CategoryChart/CategoryChart';
import { KpiGrid } from './KpiGrid/KpiGrid';
import { LowStockAlerts } from './LowStockAlerts/LowStockAlerts';
import { QuickActionsStrip } from './QuickActionsStrip/QuickActionsStrip';
import { RecentMovements } from './RecentMovements/RecentMovements';
import styles from './DashboardPage.module.css';

interface DashboardPageProps {
  summary: DashboardSummary | null;
  onInquiry: (filter: InquiryFilter) => void;
  onInspectBoard: (board: BoardWithStock) => void;
  onJump: (page: AppPageId) => void;
}

export function DashboardPage({ summary, onInquiry, onInspectBoard, onJump }: DashboardPageProps) {
  if (!summary) return <p className={styles.loading}>جاري تحميل مؤشرات المخزون...</p>;
  return (
    <motion.div className={styles.page} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <ArabicInquiryBar onSearch={onInquiry} />
      <KpiGrid summary={summary} onJump={onJump} />
      <QuickActionsStrip onJump={onJump} />
      <div className={styles.split}>
        <CategoryChart rows={summary.categorySummary} />
        <LowStockAlerts boards={summary.lowStockBoards} onInspect={onInspectBoard} />
      </div>
      <RecentMovements recentIn={summary.recentIn} recentOut={summary.recentOut} />
    </motion.div>
  );
}
