import type { CutDirection, CutMode } from '../../../../../shared/types/movements';
import styles from './CutModeSelector.module.css';

interface CutModeSelectorProps {
  mode: CutMode;
  direction: CutDirection;
  onMode: (m: CutMode) => void;
  onDirection: (d: CutDirection) => void;
}

export function CutModeSelector({ mode, direction, onMode, onDirection }: CutModeSelectorProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.group}>
        <button type="button" className={`${styles.opt} ${mode === '1d' ? styles.active : ''}`} onClick={() => onMode('1d')}>
          قص طولي 1D (افتراضي)
        </button>
        <button type="button" className={`${styles.opt} ${mode === '2d' ? styles.active : ''}`} onClick={() => onMode('2d')}>
          قص طول × عرض 2D
        </button>
      </div>
      {mode === '2d' && (
        <div className={styles.dir}>
          <label className={styles.radio}>
            <input type="radio" checked={direction === 'length_first'} onChange={() => onDirection('length_first')} />
            <span>القص الطولي أولاً</span>
          </label>
          <label className={styles.radio}>
            <input type="radio" checked={direction === 'width_first'} onChange={() => onDirection('width_first')} />
            <span>القص العرضي أولاً</span>
          </label>
        </div>
      )}
    </div>
  );
}
