import type { CutMode } from '../../../../../shared/types/movements';
import type { RectPiece } from '../../../../utils/calcRemainingRects';
import styles from './CutSplitCards.module.css';

interface CutSplitCardsProps {
  cutMode: CutMode; cutL: number; cutW: number; wholeQty: number;
  remainders: RectPiece[]; markScrap: boolean; onToggleScrap: () => void;
}

export function CutSplitCards({ cutMode, cutL, cutW, wholeQty, remainders, markScrap, onToggleScrap }: CutSplitCardsProps) {
  const cutArea = ((cutL * cutW) / 10000).toFixed(2);
  return (
    <div className={styles.grid}>
      <div className={`${styles.card} ${styles.cut}`}>
        <span className={styles.lbl}>القطعة للعميل</span>
        <strong className={styles.val}>{cutMode === 'whole' ? `${wholeQty} لوح كامل` : `${cutL} × ${cutW} سم`}</strong>
        <span className={styles.sub}>{cutMode === '1d' ? `${(cutL / 100).toFixed(2)} م طولي` : `${cutArea} م²`}</span>
      </div>
      {cutMode !== 'whole' && (
        <div className={`${styles.card} ${markScrap ? styles.scrap : styles.rem}`}>
          <div className={styles.rTop}>
            <span className={styles.lbl}>المتبقي ({remainders.length})</span>
            <button type="button" className={styles.toggle} onClick={onToggleScrap}>
              {markScrap ? 'هالك ×' : 'حفظ كباقي ✓'}
            </button>
          </div>
          <strong className={styles.val}>{remainders.length > 0 ? remainders.map((r) => `${r.lengthCm}×${r.widthCm}`).join(' | ') : 'لا يوجد متبقي'}</strong>
          <span className={styles.sub}>{markScrap ? 'سيُخصم كهالك غير مستخدم' : 'سيُحفظ كباقي متاح للاستخدام'}</span>
        </div>
      )}
    </div>
  );
}
