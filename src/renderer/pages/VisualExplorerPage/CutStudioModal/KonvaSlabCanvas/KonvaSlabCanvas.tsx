import { useState } from 'react';
import { Stage } from 'react-konva';
import type { BoardPiece, ColorSurface, PieceShapeMeta } from '../../../../../shared/types/inventory';
import type { CutMode } from '../../../../../shared/types/movements';
import { useCadViewport } from '../../../../hooks/useCadViewport';
import { useSlabTexture } from '../../../../hooks/useSlabTexture';
import { computeCadLayout } from '../../../../utils/cadLayoutMath';
import type { RectPiece } from '../../../../utils/calcRemainingRects';
import { CadToolbar } from './CadToolbar';
import { KonvaGridLayer } from './KonvaGridLayer';
import { KonvaHandlesLayer } from './KonvaHandlesLayer';
import { KonvaSlabLayer } from './KonvaSlabLayer';
import { KonvaVoidOverlay } from './KonvaVoidOverlay';
import styles from './KonvaSlabCanvas.module.css';

interface KonvaSlabCanvasProps {
  sourceL: number; sourceW: number; cutL: number; cutW: number; cutMode: CutMode;
  color: ColorSurface | null; remainders: RectPiece[]; markScrap: boolean;
  onChange: (l: number, w?: number) => void; boardSku: string; onExported?: () => void;
  shapeMeta?: PieceShapeMeta | null; siblings?: BoardPiece[]; onSelectSibling?: (p: BoardPiece) => void;
}

export function KonvaSlabCanvas(p: KonvaSlabCanvasProps) {
  const vp = useCadViewport(340);
  const { slabImg, scrapImg } = useSlabTexture(p.color);
  const [dragging, setDragging] = useState(false);
  const canvasL = p.shapeMeta ? p.shapeMeta.boardLengthCm : p.sourceL;
  const canvasW = p.shapeMeta ? p.shapeMeta.boardWidthCm : p.sourceW;
  const layout = computeCadLayout({ stageW: vp.size.width, stageH: vp.size.height, sourceL: canvasL, sourceW: canvasW, cutL: p.cutL, cutW: p.cutW, cutMode: p.cutMode, activeRect: p.shapeMeta?.pieceRect });
  const doExport = () => { if (vp.exportBlueprintPng(`cut-${p.boardSku}-${p.cutL}x${p.cutW}.png`)) p.onExported?.(); };
  return (
    <div className={styles.frame}>
      <CadToolbar cutMode={p.cutMode} markScrap={p.markScrap} snapStep={vp.snapStep} zoom={vp.zoom} onSnap={vp.setSnapStep} onZoomIn={vp.zoomIn} onZoomOut={vp.zoomOut} onResetZoom={vp.resetView} onExport={doExport} />
      <div ref={vp.containerRef} className={styles.viewport} dir="ltr">
        <Stage ref={vp.stageRef} width={vp.size.width} height={vp.size.height} scaleX={vp.zoom} scaleY={vp.zoom} x={vp.pan.x} y={vp.pan.y} onWheel={vp.onWheel}>
          <KonvaGridLayer stageW={vp.size.width} stageH={vp.size.height} sourceL={canvasL} sourceW={canvasW} layout={layout} />
          <KonvaSlabLayer cutL={p.cutL} cutW={p.cutW} cutMode={p.cutMode} remainders={p.remainders} markScrap={p.markScrap} layout={layout} slabImg={slabImg} scrapImg={scrapImg} dragging={dragging} />
          {p.shapeMeta && <KonvaVoidOverlay voids={p.shapeMeta.voids} siblings={p.siblings ?? []} slabImg={slabImg} layout={layout} onSelectSibling={p.onSelectSibling} />}
          <KonvaHandlesLayer sourceL={p.sourceL} sourceW={p.sourceW} cutL={p.cutL} cutW={p.cutW} cutMode={p.cutMode} snapStep={vp.snapStep} layout={layout} onChange={p.onChange} onDragState={setDragging} />
        </Stage>
      </div>
      <div className={styles.util}>
        <div className={styles.utilMeta}>
          <span className={styles.uCut}>القطع للعميل: <strong className="num">{layout.utilizationPct}%</strong></span>
          {p.cutMode !== 'whole' && <span className={p.markScrap ? styles.uScrap : styles.uRem}>{p.markScrap ? 'الهالك:' : 'المتبقي:'} <strong className="num">{layout.remPct}%</strong></span>}
          <span className={styles.uHint}>{p.shapeMeta ? `مقيد بمساحة الباقي ${p.sourceL}×${p.sourceW} سم` : 'Ctrl + Scroll للتكبير'}</span>
        </div>
        <div className={styles.track}><span className={styles.fillCut} style={{ width: `${layout.utilizationPct}%` }} /><span className={p.markScrap ? styles.fillScrap : styles.fillRem} style={{ width: `${layout.remPct}%` }} /></div>
      </div>
    </div>
  );
}
