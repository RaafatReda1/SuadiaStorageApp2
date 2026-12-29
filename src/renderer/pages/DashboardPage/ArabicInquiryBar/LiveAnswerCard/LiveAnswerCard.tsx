import { ArrowLeft, X } from 'lucide-react';
import type { BoardWithStock } from '../../../../../shared/types/inventory';
import type { OperationTarget } from '../../../../../shared/types/movements';
import type { InquiryFilter } from '../../../../../shared/types/reports';
import type { LiveInquiryAnswer } from '../../../../utils/answerArabicInquiry';
import { formatCompactCurrency } from '../../../../utils/formatCompactCurrency';
import { Button } from '../../../../components/common/Button/Button';
import { SlabSvgSurface } from '../../../../components/common/SlabSvgSurface/SlabSvgSurface';
import styles from './LiveAnswerCard.module.css';

interface LiveAnswerCardProps {
  answer: LiveInquiryAnswer; onClear: () => void; onOpenExplorer: (f: InquiryFilter) => void;
  onInspectBoard: (b: BoardWithStock) => void; onInspectOp?: (op: OperationTarget) => void;
}

export function LiveAnswerCard({ answer, onClear, onOpenExplorer, onInspectBoard, onInspectOp }: LiveAnswerCardProps) {
  return (
    <div className={`${styles.card} ${styles[answer.kind]}`}>
      <div className={styles.head}>
        <div><strong className={styles.title}>{answer.headlineAr}</strong><p className={styles.sub}>{answer.detailAr}</p></div>
        <button type="button" className={styles.close} onClick={onClear} aria-label="إغلاق"><X size={16} /></button>
      </div>
      {answer.highlights && answer.highlights.length > 0 && <div className={styles.stats}>{answer.highlights.map((h) => <div key={h.label} className={styles.stat}><span className={styles.sLbl}>{h.label}</span><strong className={styles.sVal}>{h.value}</strong></div>)}</div>}
      {answer.matchedOps && answer.matchedOps.length > 0 && (
        <div className={styles.ops}>{answer.matchedOps.map((op, i) => {
          const isIn = op.kind === 'in'; const ref = isIn ? (op.record.invoiceNumber || op.record.movementCode) : (op.record.invoiceOrWoNumber || op.record.movementCode);
          const val = isIn ? (op.groupRecords ?? [op.record]).reduce((s, r) => s + r.totalCost, 0) : op.record.totalPrice;
          return <button key={`${op.kind}-${op.record.id}-${i}`} type="button" className={styles.opBtn} onClick={() => onInspectOp?.(op)}><strong dir="ltr">{ref}</strong><span>{isIn ? 'وارد' : 'منصرف'} • {op.record.boardName} • {formatCompactCurrency(val)}</span></button>;
        })}</div>
      )}
      {answer.matchedBoards.length > 0 && (
        <div className={styles.boards}>{answer.matchedBoards.map((b) => (
          <button key={b.id} type="button" className={styles.bCard} onClick={() => onInspectBoard(b)}>
            <div className={styles.thumb}><SlabSvgSurface color={b.color} height={36} /></div>
            <div className={styles.bInfo}><strong>{b.name}</strong><span>{b.skuCode} • {b.wholeQty} كامل • {b.partialCount} باقي</span></div>
          </button>
        ))}</div>
      )}
      {answer.kind === 'boards' && <div className={styles.foot}><Button size="sm" onClick={() => onOpenExplorer(answer.filter)}>عرض الكل على المخطط والقص <ArrowLeft size={14} /></Button></div>}
    </div>
  );
}
