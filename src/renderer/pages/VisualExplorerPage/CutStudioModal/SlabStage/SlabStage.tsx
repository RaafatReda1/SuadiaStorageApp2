import { useId } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { ColorSurface } from '../../../../../shared/types/inventory';
import type { CutMode } from '../../../../../shared/types/movements';
import type { RectPiece } from '../../../../utils/calcRemainingRects';
import { SlabDefs } from '../../../../components/common/SlabSvgSurface/SlabDefs';
import { SlabRulers } from './SlabRulers';
import styles from './SlabStage.module.css';

interface SlabStageProps {
  sourceL: number; sourceW: number; cutL: number; cutW: number; cutMode: CutMode; color: ColorSurface | null; remainders: RectPiece[];
  dragging: 'x' | 'y' | 'xy' | null; svgRef: React.RefObject<SVGSVGElement | null>;
  onStartDrag: (axis: 'x' | 'y' | 'xy') => (e: React.PointerEvent) => void; onMove: (e: React.PointerEvent) => void; onEnd: () => void;
}
export function SlabStage(p: SlabStageProps) {
  const uid = useId().replace(/:/g, '');
  const svgW = 540;
  const svgH = Math.max(140, Math.min(270, (p.sourceW / Math.max(1, p.sourceL)) * svgW * 1.15));
  const cW = (Math.min(p.sourceL, Math.max(0, p.cutL)) / Math.max(1, p.sourceL)) * svgW;
  const cH = (Math.min(p.sourceW, Math.max(0, p.cutW)) / Math.max(1, p.sourceW)) * svgH;
  const gap = p.cutMode === 'whole' ? 0 : 8;
  return (
    <div className={styles.wrap}>
      <div className={styles.topRow}>
        <div className={styles.legend}><span className={styles.lCut}>قطعة العميل</span>{p.cutMode !== 'whole' && <span className={styles.lRem}>المتبقي بالمخزون</span>}</div>
        {p.cutMode !== 'whole' && <span className={styles.dragHint}><MoveHorizontal size={13} /> اسحب خط القص مباشرة على اللوح</span>}
      </div>
      <svg ref={p.svgRef} viewBox={`-44 -34 ${svgW + 76} ${svgH + 58}`} className={styles.svg} onPointerMove={p.onMove} onPointerUp={p.onEnd} onPointerCancel={p.onEnd}>
        <defs><SlabDefs id={`st-${uid}`} color={p.color} /></defs>
        <SlabRulers sourceL={p.sourceL} sourceW={p.sourceW} svgW={svgW} svgH={svgH} />
        {p.remainders.map((r, i) => {
          const rx = (r.x / p.sourceL) * svgW + (r.x > 0 ? gap : 0);
          const ry = (r.y / p.sourceW) * svgH + (r.y > 0 ? gap : 0);
          const rw = Math.max(0, (r.lengthCm / p.sourceL) * svgW);
          const rh = Math.max(0, (r.widthCm / p.sourceW) * svgH);
          return <g key={i}>
            <rect x={rx} y={ry} width={rw} height={rh} rx={6} fill={`url(#st-${uid})`} fillOpacity={0.55} stroke="#3b82f6" strokeWidth={1.6} strokeDasharray="6 4" />
            <rect x={rx} y={ry} width={rw} height={rh} rx={6} fill="#1e3a5f" fillOpacity={0.28} />
            {rw > 42 && rh > 28 && <text x={rx + rw / 2} y={ry + rh / 2} textAnchor="middle" dominantBaseline="middle" className={styles.remLabel}>{`${r.lengthCm}×${r.widthCm}`}</text>}
          </g>;
        })}
        <rect x={0} y={0} width={cW} height={cH} rx={6} fill={`url(#st-${uid})`} stroke={p.dragging ? '#d4ff24' : '#9dc209'} strokeWidth={3} className={styles.cutRect} />
        <rect x={0} y={0} width={cW} height={cH} rx={6} fill="#9dc209" fillOpacity={0.14} pointerEvents="none" />
        <g pointerEvents="none"><rect x={Math.max(4, cW / 2 - 58)} y={Math.max(4, cH / 2 - 15)} width={116} height={30} rx={15} fill="rgba(17,19,18,0.82)" /><text x={Math.max(62, cW / 2)} y={Math.max(19, cH / 2)} textAnchor="middle" dominantBaseline="middle" className={styles.cutLabel}>{`${p.cutL} × ${p.cutW} سم`}</text></g>
        {p.cutMode !== 'whole' && <g onPointerDown={p.onStartDrag('x')} className={styles.handleX}><line x1={cW + gap / 2} y1={-8} x2={cW + gap / 2} y2={svgH + 8} stroke="#ef4444" strokeWidth={3} strokeDasharray="6 4" /><rect x={cW + gap / 2 - 10} y={cH / 2 - 22} width={20} height={44} rx={10} fill="#9dc209" stroke="#111312" strokeWidth={2} /><line x1={cW + gap / 2 - 3} y1={cH / 2 - 10} x2={cW + gap / 2 - 3} y2={cH / 2 + 10} stroke="#111312" strokeWidth={1.6} /><line x1={cW + gap / 2 + 3} y1={cH / 2 - 10} x2={cW + gap / 2 + 3} y2={cH / 2 + 10} stroke="#111312" strokeWidth={1.6} /></g>}
        {p.cutMode === '2d' && <circle cx={cW} cy={cH} r={11} fill="#b8e319" stroke="#111312" strokeWidth={2.5} className={styles.handleXY} onPointerDown={p.onStartDrag('xy')} />}
      </svg>
    </div>
  );
}