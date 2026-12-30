import { useRef } from 'react';
import type { CropRect } from '../../../utils/processBoardPhoto';
import styles from './InteractiveCropBox.module.css';

interface InteractiveCropBoxProps {
  imageUrl: string;
  crop: CropRect;
  onChange: (next: CropRect) => void;
}
type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se';
const cl = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function InteractiveCropBox({ imageUrl, crop, onChange }: InteractiveCropBoxProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const startDrag = (mode: DragMode) => (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    const box = stageRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || box.height <= 0) return;
    const x0 = e.clientX, y0 = e.clientY, init = { ...crop };
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - x0) / box.width, dy = (ev.clientY - y0) / box.height;
      if (mode === 'move') { onChange({ ...init, x: cl(init.x + dx, 0, 1 - init.w), y: cl(init.y + dy, 0, 1 - init.h) }); return; }
      let nx = init.x, ny = init.y, nw = init.w, nh = init.h;
      if (mode.includes('w')) { nx = cl(init.x + dx, 0, init.x + init.w - 0.14); nw = init.x + init.w - nx; }
      if (mode.includes('e')) { nw = cl(init.w + dx, 0.14, 1 - init.x); }
      if (mode.includes('n')) { ny = cl(init.y + dy, 0, init.y + init.h - 0.14); nh = init.y + init.h - ny; }
      if (mode.includes('s')) { nh = cl(init.h + dy, 0.14, 1 - init.y); }
      onChange({ x: Number(nx.toFixed(4)), y: Number(ny.toFixed(4)), w: Number(nw.toFixed(4)), h: Number(nh.toFixed(4)) });
    };
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
  };
  return (
    <div className={styles.wrap} dir="ltr">
      <div ref={stageRef} className={styles.stage}>
        <img src={imageUrl} alt="قص وتدوير صورة اللوح" className={styles.img} draggable={false} />
        <div className={styles.cropRect} style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }} onPointerDown={startDrag('move')}>
          <span className={`${styles.handle} ${styles.nw}`} onPointerDown={startDrag('nw')} />
          <span className={`${styles.handle} ${styles.ne}`} onPointerDown={startDrag('ne')} />
          <span className={`${styles.handle} ${styles.sw}`} onPointerDown={startDrag('sw')} />
          <span className={`${styles.handle} ${styles.se}`} onPointerDown={startDrag('se')} />
        </div>
      </div>
    </div>
  );
}
