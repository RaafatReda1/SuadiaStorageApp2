import { Building2, FileSpreadsheet, FileText, Mail, Phone, Truck } from 'lucide-react';
import { Badge } from '../../../../components/common/Badge/Badge';
import { Button } from '../../../../components/common/Button/Button';
import { formatCompactCurrency } from '../../../../utils/formatCompactCurrency';
import { formatCurrency } from '../../../../utils/formatCurrency';
import styles from './StatementHeader.module.css';

interface StatementHeaderProps {
  kind: 'client' | 'supplier'; name: string; subtitle?: string;
  phone?: string | null; email?: string | null;
  tierLabel: string; tierTone: 'lime' | 'ok' | 'warn' | 'err' | 'info' | 'neutral';
  totalValue: number; count: number; totalQty: number; maxValue: number; avgValue: number;
  extraLabel: string; extraValue: string; extraSub?: string; qtySub?: string;
  onExport: (fmt: 'excel' | 'pdf') => void;
}

export function StatementHeader(p: StatementHeaderProps) {
  const isCli = p.kind === 'client';
  const Icon = isCli ? Building2 : Truck;
  return (
    <div className={styles.wrap}>
      <div className={styles.banner}>
        <div className={styles.ident}>
          <span className={styles.iconBox}><Icon size={20} /></span>
          <div className={styles.meta}>
            <div className={styles.titleRow}>
              <h3 className={styles.name}>{p.name}</h3>
              {p.subtitle && <span className={styles.typePill}>{p.subtitle}</span>}
              <Badge tone={p.tierTone}>{p.tierLabel}</Badge>
            </div>
            {(p.phone || p.email) && (
              <div className={styles.contacts}>
                {p.phone && <span><Phone size={12} /><span dir="ltr">{p.phone}</span></span>}
                {p.email && <span><Mail size={12} /><span dir="ltr">{p.email}</span></span>}
              </div>
            )}
          </div>
        </div>
        <div className={styles.acts}>
          <Button variant="secondary" size="sm" onClick={() => p.onExport('excel')}><FileSpreadsheet size={14} /><span>تصدير Excel</span></Button>
          <Button variant="secondary" size="sm" onClick={() => p.onExport('pdf')}><FileText size={14} /><span>تصدير PDF</span></Button>
        </div>
      </div>
      <div className={styles.kpis}>
        <div className={`${styles.kpi} ${styles.primary}`}><span>{isCli ? 'إجمالي التعاملات' : 'إجمالي التوريدات'}</span><strong className={styles.limeVal}><span className="num">{formatCurrency(p.totalValue)}</span></strong><small>{p.count} حركة مسجلة</small></div>
        <div className={styles.kpi}><span>{p.extraLabel}</span><strong><span className="num">{p.extraValue}</span></strong>{p.extraSub && <small>{p.extraSub}</small>}</div>
        <div className={styles.kpi}><span>{isCli ? 'أكبر فاتورة' : 'أكبر شحنة'}</span><strong><span className="num">{formatCurrency(p.maxValue)}</span></strong><small>المتوسط: <span className="num">{formatCompactCurrency(p.avgValue)}</span></small></div>
        <div className={styles.kpi}><span>إجمالي الكمية</span><strong><span className="num">{p.totalQty}</span> <span className={styles.unit}>لوح/قطعة</span></strong>{p.qtySub && <small>{p.qtySub}</small>}</div>
      </div>
    </div>
  );
}
