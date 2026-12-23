import { Download, Magnet, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { CutMode } from '../../../../../shared/types/movements';
import type { SnapStep } from '../../../../hooks/useCadViewport';
import styles from './CadToolbar.module.css';

interface CadToolbarProps {
  cutMode: CutMode; markScrap: boolean; snapStep: SnapStep; zoom: number;
  onSnap: (s: SnapStep) => void; onZoomIn: () => void; onZoomOut: () => void;
  onResetZoom: () => void; onExport: () => void;
}

export function CadToolbar(p: CadToolbarProps) {
  return (
    <div className={styles.bar}>
      <div className={styles.legend}>
        <span className={styles.lCut}>قطعة العميل</span>
        {p.cutMode !== 'whole' && (
          <span className={p.markScrap ? styles.lScrap : styles.lRem}>
            {p.markScrap ? 'هالك (مُتلف)' : 'المتبقي بالمخزون'}
          </span>
        )}
      </div>
      <div className={styles.tools}>
        {p.cutMode !== 'whole' && (
          <div className={styles.group} title="دقة الالتصاق أثناء السحب">
            <Magnet size={13} className={styles.ic} />
            {([1, 5, 10] as const).map((s) => (
              <button key={s} type="button" className={`${styles.pill} ${p.snapStep === s ? styles.on : ''}`} onClick={() => p.onSnap(s)}>{s} سم</button>
            ))}
          </div>
        )}
        <div className={styles.group}>
          <button type="button" className={styles.btn} onClick={p.onZoomOut} title="تصغير"><ZoomOut size={14} /></button>
          <button type="button" className={styles.pct} onClick={p.onResetZoom} title="إعادة ضبط التكبير"><RotateCcw size={11} /><span>{Math.round(p.zoom * 100)}%</span></button>
          <button type="button" className={styles.btn} onClick={p.onZoomIn} title="تكبير"><ZoomIn size={14} /></button>
        </div>
        <button type="button" className={styles.expBtn} onClick={p.onExport} title="تنزيل مخطط القص للورشة">
          <Download size={13} /><span>PNG</span>
        </button>
      </div>
    </div>
  );
}
