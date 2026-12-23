import { Minus, Plus } from 'lucide-react';
import type { CutMode } from '../../../../../shared/types/movements';
import styles from './CadDimensionBar.module.css';

interface CadDimensionBarProps {
  sourceL: number; sourceW: number; cutL: number; cutW: number; cutMode: CutMode;
  onChange: (l: number, w?: number) => void;
}

export function CadDimensionBar({ sourceL, sourceW, cutL, cutW, cutMode, onChange }: CadDimensionBarProps) {
  if (cutMode === 'whole') return null;
  const clamp = (v: number, max: number) => Math.max(1, Math.min(max, Math.round(v) || 1));
  const presets = [
    { label: 'ربع ¼', l: Math.round(sourceL * 0.25), w: cutMode === '2d' ? Math.round(sourceW * 0.5) : undefined },
    { label: 'نصف ½', l: Math.round(sourceL * 0.5), w: cutMode === '2d' ? Math.round(sourceW * 0.5) : undefined },
    { label: '¾', l: Math.round(sourceL * 0.75), w: cutMode === '2d' ? Math.round(sourceW * 0.75) : undefined },
    ...(sourceL >= 100 ? [{ label: '1 م', l: 100, w: undefined }] : []),
    ...(sourceL >= 150 ? [{ label: '1.5 م', l: 150, w: undefined }] : []),
    ...(sourceL >= 200 ? [{ label: '2 م', l: 200, w: undefined }] : []),
  ];
  return (
    <div className={styles.wrap}>
      <div className={styles.dims}>
        <div className={styles.field}>
          <span className={styles.lbl}>الطول (سم)</span>
          <div className={styles.ctrl}>
            <button type="button" className={styles.sBtn} onClick={() => onChange(clamp(cutL - 5, sourceL))}><Minus size={13} /></button>
            <input type="number" className={styles.num} dir="ltr" value={cutL} min={1} max={sourceL} onChange={(e) => onChange(clamp(Number(e.target.value), sourceL))} />
            <button type="button" className={styles.sBtn} onClick={() => onChange(clamp(cutL + 5, sourceL))}><Plus size={13} /></button>
          </div>
        </div>
        {cutMode === '2d' && (
          <div className={styles.field}>
            <span className={styles.lbl}>العرض (سم)</span>
            <div className={styles.ctrl}>
              <button type="button" className={styles.sBtn} onClick={() => onChange(cutL, clamp(cutW - 5, sourceW))}><Minus size={13} /></button>
              <input type="number" className={styles.num} dir="ltr" value={cutW} min={1} max={sourceW} onChange={(e) => onChange(cutL, clamp(Number(e.target.value), sourceW))} />
              <button type="button" className={styles.sBtn} onClick={() => onChange(cutL, clamp(cutW + 5, sourceW))}><Plus size={13} /></button>
            </div>
          </div>
        )}
      </div>
      <div className={styles.chips}>{presets.map((pr) => <button key={pr.label} type="button" className={`${styles.chip} ${Math.abs(cutL - pr.l) <= 2 ? styles.on : ''}`} onClick={() => onChange(pr.l, pr.w)}>{pr.label}</button>)}</div>
    </div>
  );
}
