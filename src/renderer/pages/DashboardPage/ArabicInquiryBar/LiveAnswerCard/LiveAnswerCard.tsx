import { ArrowLeft, X } from 'lucide-react';
import type { BoardWithStock } from '../../../../../shared/types/inventory';
import type { InquiryFilter } from '../../../../../shared/types/reports';
import type { LiveInquiryAnswer } from '../../../../utils/answerArabicInquiry';
import { Button } from '../../../../components/common/Button/Button';
import { SlabSvgSurface } from '../../../../components/common/SlabSvgSurface/SlabSvgSurface';
import styles from './LiveAnswerCard.module.css';

interface LiveAnswerCardProps {
  answer: LiveInquiryAnswer;
  onClear: () => void;
  onOpenExplorer: (f: InquiryFilter) => void;
  onInspectBoard: (b: BoardWithStock) => void;
}

export function LiveAnswerCard({ answer, onClear, onOpenExplorer, onInspectBoard }: LiveAnswerCardProps) {
  return (
    <div className={`${styles.card} ${styles[answer.kind]}`}>
      <div className={styles.head}>
        <div><strong className={styles.title}>{answer.headlineAr}</strong><p className={styles.sub}>{answer.detailAr}</p></div>
        <button type="button" className={styles.close} onClick={onClear} aria-label="إغلاق"><X size={16} /></button>
      </div>
      {answer.highlights && answer.highlights.length > 0 && (
        <div className={styles.stats}>{answer.highlights.map((h) => (
          <div key={h.label} className={styles.stat}><span className={styles.sLbl}>{h.label}</span><strong className={styles.sVal}>{h.value}</strong></div>
        ))}</div>
      )}
      {answer.matchedBoards.length > 0 && (
        <div className={styles.boards}>{answer.matchedBoards.map((b) => (
          <button key={b.id} type="button" className={styles.bCard} onClick={() => onInspectBoard(b)}>
            <div className={styles.thumb}><SlabSvgSurface color={b.color} height={36} /></div>
            <div className={styles.bInfo}><strong>{b.name}</strong><span>{b.skuCode} • {b.wholeQty} كامل • {b.partialCount} باقي</span></div>
          </button>
        ))}</div>
      )}
      {answer.kind === 'boards' && (
        <div className={styles.foot}>
          <Button size="sm" onClick={() => onOpenExplorer(answer.filter)}>عرض الكل على المخطط والقص <ArrowLeft size={14} /></Button>
        </div>
      )}
    </div>
  );
}
