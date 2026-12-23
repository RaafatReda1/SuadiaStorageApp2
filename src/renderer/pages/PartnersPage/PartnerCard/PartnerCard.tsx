import { FileSpreadsheet, FileText, Phone, Receipt, Scissors, Tag } from 'lucide-react';
import type { ClientAnalyticsRow, SupplierAnalyticsRow } from '../../../../shared/types/reports';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { formatDate } from '../../../utils/formatDate';
import { CLIENT_TYPE_AR, TIER_META } from '../../../utils/partnerFilterUtils';
import { PartnerMetricsStrip } from './PartnerMetricsStrip';
import styles from './PartnerCard.module.css';

interface PartnerCardProps {
  rank: number; kind: 'client' | 'supplier'; poolTotal: number;
  client?: ClientAnalyticsRow; supplier?: SupplierAnalyticsRow;
  onStatement: () => void; onExport: (fmt: 'excel' | 'pdf') => void;
}

export function PartnerCard({ rank, kind, poolTotal, client: c, supplier: s, onStatement, onExport }: PartnerCardProps) {
  const isCli = kind === 'client';
  const name = isCli ? c!.name : s!.name; const phone = isCli ? c!.phone : s!.phone;
  const tierKey = isCli ? c!.tier : s!.tier; const tier = TIER_META[tierKey] ?? TIER_META.normal;
  const lastDate = isCli ? c!.lastOrderDate : s!.lastSupplyDate;
  const favBoard = isCli ? c!.favoriteBoardName : s!.topBoardName;
  const tierCls = tierKey === 'vip' || tierKey === 'primary' ? styles.vip : tierKey === 'active' ? styles.active : tierKey === 'inactive' ? styles.dim : '';
  const medalCls = rank === 1 ? styles.gold : rank === 2 ? styles.silver : rank === 3 ? styles.bronze : '';
  return (
    <article className={`${styles.card} ${tierCls}`}>
      <div className={styles.head}>
        <div className={styles.ident}>
          <span className={`${styles.rank} ${medalCls}`}><span className="num">#{rank}</span></span>
          <div className={styles.names}>
            <div className={styles.nRow}><strong className={styles.name}>{name}</strong>{isCli && c && <span className={styles.typePill}>{CLIENT_TYPE_AR[c.clientType]}</span>}</div>
            {phone && <span className={styles.phone}><Phone size={11} /><span dir="ltr">{phone}</span></span>}
          </div>
        </div>
        <Badge tone={tier.tone}>{tier.label}</Badge>
      </div>
      <PartnerMetricsStrip kind={kind} total={isCli ? c!.totalSpent : s!.totalSuppliedValue} poolTotal={poolTotal} maxInv={isCli ? c!.maxInvoiceValue : s!.maxShipmentValue} count={isCli ? c!.invoiceCount : s!.shipmentCount} marginPct={isCli ? c!.profitMarginPct : undefined} profit={isCli ? c!.estimatedProfit : undefined} avgUnitCost={!isCli ? s!.avgUnitCost : undefined} skuCount={!isCli ? s!.linkedSkuCount : undefined} />
      <div className={styles.chips}>
        {favBoard && <span className={styles.chip}><Tag size={11} /><span>{favBoard}</span></span>}
        {isCli && c!.cutOrdersCount > 0 && <span className={`${styles.chip} ${styles.cutChip}`}><Scissors size={11} /><span>{c!.cutOrdersCount} عمليات قص</span></span>}
        <span className={styles.last}>{lastDate ? `آخر حركة: ${formatDate(lastDate)}` : 'لا توجد حركات'}</span>
      </div>
      <div className={styles.foot}>
        <Button variant="secondary" size="sm" className={styles.stmtBtn} onClick={onStatement}><Receipt size={14} /><span>كشف الحساب والفواتير</span></Button>
        <div className={styles.expGroup}>
          <button type="button" className={styles.expBtn} onClick={() => onExport('excel')} title="تصدير Excel"><FileSpreadsheet size={13} /><span>Excel</span></button>
          <button type="button" className={styles.expBtn} onClick={() => onExport('pdf')} title="تصدير PDF"><FileText size={13} /><span>PDF</span></button>
        </div>
      </div>
    </article>
  );
}
