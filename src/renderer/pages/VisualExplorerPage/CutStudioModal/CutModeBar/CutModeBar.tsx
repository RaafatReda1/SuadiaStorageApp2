import { motion } from 'framer-motion';
import { Columns2, Grid2x2, Square } from 'lucide-react';
import type { CutDirection, CutMode } from '../../../../../shared/types/movements';
import { motionTokens } from '../../../../utils/motionTokens';
import styles from './CutModeBar.module.css';

interface CutModeBarProps {
  mode: CutMode; direction: CutDirection; allowWhole: boolean;
  onMode: (m: CutMode) => void; onDirection: (d: CutDirection) => void;
}

export function CutModeBar({ mode, direction, allowWhole, onMode, onDirection }: CutModeBarProps) {
  const opts: { id: CutMode; label: string; icon: typeof Columns2 }[] = [
    { id: '1d', label: 'قص طولي 1D', icon: Columns2 },
    { id: '2d', label: 'قص مساحة 2D', icon: Grid2x2 },
    ...(allowWhole ? [{ id: 'whole' as CutMode, label: 'لوح كامل', icon: Square }] : []),
  ];
  return (
    <div className={styles.wrap}>
      <div className={styles.seg}>
        {opts.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" className={`${styles.btn} ${mode === id ? styles.active : ''}`} onClick={() => onMode(id)}>
            {mode === id && <motion.span layoutId="cut-mode-pill" className={styles.pill} transition={motionTokens.spring.snappy} />}
            <Icon size={15} className={styles.fg} /><span className={styles.fg}>{label}</span>
          </button>
        ))}
      </div>
      {mode === '2d' && (
        <button type="button" className={styles.flip} onClick={() => onDirection(direction === 'length_first' ? 'width_first' : 'length_first')}>
          {direction === 'length_first' ? 'اتجاه الباقي: طولي أولاً ⇄' : 'اتجاه الباقي: عرضي أولاً ⇄'}
        </button>
      )}
    </div>
  );
}
