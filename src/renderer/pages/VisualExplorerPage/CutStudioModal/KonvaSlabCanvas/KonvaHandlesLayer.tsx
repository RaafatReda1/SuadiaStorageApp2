import { Circle, Group, Layer, Line, Rect } from 'react-konva';
import type Konva from 'konva';
import type { CutMode } from '../../../../../shared/types/movements';
import { snapCm, type CadLayout } from '../../../../utils/cadLayoutMath';

interface KonvaHandlesLayerProps {
  sourceL: number; sourceW: number; cutL: number; cutW: number; cutMode: CutMode;
  snapStep: number; layout: CadLayout; onChange: (l: number, w?: number) => void;
  onDragState: (active: boolean) => void;
}

const setCursor = (e: Konva.KonvaEventObject<MouseEvent>, cursor: string) => { const el = e.target.getStage()?.container(); if (el) el.style.cursor = cursor; };

export function KonvaHandlesLayer(p: KonvaHandlesLayerProps) {
  if (p.cutMode === 'whole') return null;
  const { activePxX: ax, activePxY: ay, activePxW: aw, activePxH: ah, pxPerCmX, pxPerCmY, cutPxW, cutPxH, gapPx } = p.layout;
  const lx = ax + cutPxW + gapPx / 2;
  const ly = ay + cutPxH + gapPx / 2;
  const onXMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    const rawL = (e.target.x() - ax - gapPx / 2) / pxPerCmX;
    p.onChange(snapCm(rawL, p.snapStep, p.sourceL), p.cutMode === '2d' ? p.cutW : undefined);
  };
  const onYMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    const rawW = (e.target.y() - ay - gapPx / 2) / pxPerCmY;
    p.onChange(p.cutL, snapCm(rawW, p.snapStep, p.sourceW));
  };
  const onXYMove = (e: Konva.KonvaEventObject<DragEvent>) => {
    const rawL = (e.target.x() - ax) / pxPerCmX;
    const rawW = (e.target.y() - ay) / pxPerCmY;
    p.onChange(snapCm(rawL, p.snapStep, p.sourceL), snapCm(rawW, p.snapStep, p.sourceW));
  };
  return (
    <Layer>
      <Line points={[lx, ay - 8, lx, ay + ah + 8]} stroke="#ef4444" strokeWidth={2.2} dash={[7, 4]} shadowColor="#ef4444" shadowBlur={10} listening={false} />
      {p.cutMode === '2d' && <Line points={[ax - 8, ly, ax + aw + 8, ly]} stroke="#f97316" strokeWidth={2} dash={[7, 4]} shadowColor="#f97316" shadowBlur={8} listening={false} />}
      <Group x={lx} y={ay + cutPxH / 2} draggable dragBoundFunc={(pos) => ({ x: Math.max(ax + 12, Math.min(ax + aw + gapPx / 2, pos.x)), y: ay + cutPxH / 2 })} onDragStart={() => p.onDragState(true)} onDragMove={onXMove} onDragEnd={() => p.onDragState(false)} onMouseEnter={(e) => setCursor(e, 'ew-resize')} onMouseLeave={(e) => setCursor(e, 'default')}>
        <Rect x={-10} y={-22} width={20} height={44} cornerRadius={10} fill="#a8d117" stroke="#0b0f0d" strokeWidth={2} shadowColor="#a8d117" shadowBlur={10} shadowOpacity={0.5} />
        <Line points={[-3, -9, -3, 9]} stroke="#0b0f0d" strokeWidth={1.6} /><Line points={[3, -9, 3, 9]} stroke="#0b0f0d" strokeWidth={1.6} />
      </Group>
      {p.cutMode === '2d' && <Group x={ax + cutPxW / 2} y={ly} draggable dragBoundFunc={(pos) => ({ x: ax + cutPxW / 2, y: Math.max(ay + 12, Math.min(ay + ah + gapPx / 2, pos.y)) })} onDragStart={() => p.onDragState(true)} onDragMove={onYMove} onDragEnd={() => p.onDragState(false)} onMouseEnter={(e) => setCursor(e, 'ns-resize')} onMouseLeave={(e) => setCursor(e, 'default')}>
        <Rect x={-22} y={-10} width={44} height={20} cornerRadius={10} fill="#f59e0b" stroke="#0b0f0d" strokeWidth={2} />
        <Line points={[-9, -3, 9, -3]} stroke="#0b0f0d" strokeWidth={1.6} /><Line points={[-9, 3, 9, 3]} stroke="#0b0f0d" strokeWidth={1.6} />
      </Group>}
      {p.cutMode === '2d' && <Circle x={ax + cutPxW} y={ay + cutPxH} radius={11} fill="#d9ff3b" stroke="#0b0f0d" strokeWidth={2.5} shadowColor="#a8d117" shadowBlur={12} draggable dragBoundFunc={(pos) => ({ x: Math.max(ax + 12, Math.min(ax + aw, pos.x)), y: Math.max(ay + 12, Math.min(ay + ah, pos.y)) })} onDragStart={() => p.onDragState(true)} onDragMove={onXYMove} onDragEnd={() => p.onDragState(false)} onMouseEnter={(e) => setCursor(e, 'nwse-resize')} onMouseLeave={(e) => setCursor(e, 'default')} />}
    </Layer>
  );
}
