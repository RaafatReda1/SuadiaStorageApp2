import type { CutMode } from '../../../../../shared/types/movements';
import { Input } from '../../../../components/common/Input/Input';
import styles from './CutInputs.module.css';

interface CutInputsProps {
  sourceL: number;
  sourceW: number;
  cutMode: CutMode;
  cutLength: string;
  cutWidth: string;
  wholeQty: string;
  isRemnant: boolean;
  markScrap: boolean;
  onCutLength: (v: string) => void;
  onCutWidth: (v: string) => void;
  onWholeQty: (v: string) => void;
  onMarkScrap: (v: boolean) => void;
}

export function CutInputs(p: CutInputsProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <Input label={`طول القص المطلوب (الحد ${p.sourceL} سم)`} value={p.cutLength} onChange={(e) => p.onCutLength(e.target.value)} />
        {p.cutMode === '2d' && (
          <Input label={`عرض القص المطلوب (الحد ${p.sourceW} سم)`} value={p.cutWidth} onChange={(e) => p.onCutWidth(e.target.value)} />
        )}
        {!p.isRemnant && (
          <Input label="ألواح كاملة إضافية" value={p.wholeQty} onChange={(e) => p.onWholeQty(e.target.value)} />
        )}
      </div>
      <input
        type="range"
        min={1}
        max={p.sourceL}
        value={Math.min(p.sourceL, Number(p.cutLength) || 1)}
        onChange={(e) => p.onCutLength(e.target.value)}
        className={styles.slider}
      />
      <label className={styles.check}>
        <input type="checkbox" checked={p.markScrap} onChange={(e) => p.onMarkScrap(e.target.checked)} />
        <span>اعتبار المتبقي هالكاً (غير قابل للاستخدام)</span>
      </label>
    </div>
  );
}
