import type { OperationTarget, StockInRecord, StockOutRecord } from '../../../../shared/types/movements';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDate } from '../../../utils/formatDate';
import { groupStockInOperations } from '../../../utils/groupStockInOperations';
import styles from './RecentMovements.module.css';

interface RecentMovementsProps {
  recentIn: StockInRecord[]; recentOut: StockOutRecord[];
  onInspectOp?: (op: OperationTarget) => void;
}

export function RecentMovements({ recentIn, recentOut, onInspectOp }: RecentMovementsProps) {
  const inGroups = groupStockInOperations(recentIn).slice(0, 6);
  return (
    <Card className={styles.card}>
      <div className={styles.titleRow}><h3 className={styles.title}>أحدث حركات الوارد والمنصرف</h3><InfoTooltip {...CARD_HELP.recentMovements} /></div>
      <div className={styles.cols}>
        <div className={styles.col}>
          <span className={styles.sub}>الوارد</span>
          {inGroups.map((g) => (
            <button key={g.key} type="button" className={styles.row} onClick={() => onInspectOp?.({ kind: 'in', record: g.records[0], groupRecords: g.records })} title="اضغط لمعاينة أو تعديل العملية">
              <div className={styles.info}><strong>{g.boardName}{g.lines.length > 1 ? ` (${g.lines.length} ألوان)` : ''}</strong><div className={styles.meta}>{g.invoiceNumber || g.primaryCode} • {g.supplierName} • {formatDate(g.movementDate)}</div></div>
              <Badge tone="ok">+{g.totalQty}</Badge>
            </button>
          ))}
        </div>
        <div className={styles.col}>
          <span className={styles.sub}>المنصرف</span>
          {recentOut.map((r) => (
            <button key={r.id} type="button" className={styles.row} onClick={() => onInspectOp?.({ kind: 'out', record: r })} title="اضغط لمعاينة أو تعديل العملية">
              <div className={styles.info}><strong>{r.boardName}</strong><div className={styles.meta}>{r.clientName} • {formatCurrency(r.totalPrice)}</div></div>
              <Badge tone={r.isPartial ? 'info' : 'warn'}>{r.isPartial ? 'قص' : `-${r.qty}`}</Badge>
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
