import { Minus, Plus } from 'lucide-react';
import type { CutMode } from '../../../../../shared/types/movements';
import styles from './CutPresetChips.module.css';

interface CutPresetChipsProps {
  sourceL: number; sourceW: number; cutL: number; cutW: number; cutMode: CutMode;
  onPreset: (l: number, w?: number) => void; onStepL: (delta: number) => void;
}

export function CutPresetChips({ sourceL, sourceW, cutL, cutW, cutMode, onPreset, onStepL }: CutPresetChipsProps) {
  if (cutMode === 'whole') return null;
  const presets = [
    { label: 'ربع ¼', l: Math.round(sourceL * 0.25), w: cutMode === '2d' ? Math.round(sourceW * 0.5) : undefined },
    { label: 'نصف ½', l: Math.round(sourceL * 0.5), w: cutMode === '2d' ? Math.round(sourceW * 0.5) : undefined },
    { label: '¾', l: Math.round(sourceL * 0.75), w: cutMode === '2d' ? Math.round(sourceW * 0.75) : undefined },
    ...(sourceL >= 100 ? [{ label: '1 م', l: 100, w: undefined }] : []),
    ...(sourceL >= 150 ? [{ label: '1.5 م', l: 150, w: undefined }] : []),
    ...(sourceL >= 200 ? [{ label: '2 م', l: 200, w: undefined }] : []),
  ];
  return (
    <div className={styles.row}>
      <div className={styles.chips}>
        {presets.map((pr) => (
          <button key={pr.label} type="button" className={`${styles.chip} ${Math.abs(cutL - pr.l) <= 2 ? styles.on : ''}`} onClick={() => onPreset(pr.l, pr.w)}>
            {pr.label}
          </button>
        ))}
      </div>
      <div className={styles.stepper}>
        <button type="button" className={styles.sBtn} onClick={() => onStepL(-10)} title="-10 سم"><Minus size={14} /></button>
        <span className={styles.sVal}>{cutL}{cutMode === '2d' ? `×${cutW}` : ''} سم</span>
        <button type="button" className={styles.sBtn} onClick={() => onStepL(10)} title="+10 سم"><Plus size={14} /></button>
      </div>
    </div>
  );
}
