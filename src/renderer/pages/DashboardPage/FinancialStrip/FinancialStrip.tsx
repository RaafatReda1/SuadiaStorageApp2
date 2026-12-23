import { ArrowDownLeft, ArrowUpRight, TrendingUp, Wallet } from 'lucide-react';
import type { DashboardSummary } from '../../../../shared/types/reports';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../utils/formatCurrency';
import styles from './FinancialStrip.module.css';

export function FinancialStrip({ summary }: { summary: DashboardSummary }) {
  const profitTone = summary.profitMarginPct >= 25 ? 'ok' : summary.profitMarginPct >= 10 ? 'amber' : 'err';
  const profitTag = summary.profitMarginPct >= 25 ? 'هامش قوي' : summary.profitMarginPct >= 10 ? 'هامش متوسط' : 'هامش منخفض';
  const cfTone = summary.netCashflow > 0 ? 'ok' : summary.netCashflow === 0 ? 'info' : 'err';
  const cfTag = summary.netCashflow > 0 ? 'فائض نقدي' : summary.netCashflow === 0 ? 'متوازن' : 'شراء أعلى من البيع';
  const items = [
    { key: 'rev', label: 'إجمالي الإيرادات (المبيعات)', val: summary.totalRevenue, sub: `${summary.totalOutQty} لوح / وحدة منصرفة`, tag: summary.totalRevenue > 0 ? 'مبيعات نشطة' : 'بدون مبيعات', tone: summary.totalRevenue > 0 ? 'lime' : 'info', help: CARD_HELP.revenue, Icon: ArrowUpRight },
    { key: 'pur', label: 'إجمالي المشتريات (الوارد)', val: summary.totalPurchases, sub: 'إجمالي تكلفة شحنات الوارد', tag: `${summary.totalInQty} لوح وارد`, tone: 'amber', help: CARD_HELP.purchases, Icon: ArrowDownLeft },
    { key: 'prf', label: 'صافي الربح التقديري', val: summary.totalProfit, sub: `هامش ${summary.profitMarginPct}% • تكلفة المباع ${formatCompactCurrency(summary.totalCogs)}`, tag: profitTag, tone: profitTone, help: CARD_HELP.profit, Icon: TrendingUp },
    { key: 'cf', label: 'صافي التدفق النقدي', val: summary.netCashflow, sub: 'الإيرادات − المشتريات المدفوعة', tag: cfTag, tone: cfTone, help: CARD_HELP.cashflow, Icon: Wallet },
  ];
  return (
    <div className={styles.grid}>
      {items.map(({ key, label, val, sub, tag, tone, help, Icon }) => (
        <article key={key} className={`${styles.card} ${styles[tone]}`} title={formatCurrency(val)}>
          <div className={styles.top}>
            <div className={styles.labelRow}><span className={styles.label}>{label}</span><InfoTooltip {...help} /></div>
            <span className={styles.ic}><Icon size={16} /></span>
          </div>
          <div className={styles.valRow}><strong className={`${styles.val} num`}>{formatCompactCurrency(val)}</strong><span className={styles.tag}>{tag}</span></div>
          <span className={styles.sub}>{sub}</span>
        </article>
      ))}
    </div>
  );
}
