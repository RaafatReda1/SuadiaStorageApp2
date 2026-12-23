import { Group, Label, Layer, Rect, Tag, Text } from 'react-konva';
import type { CutMode } from '../../../../../shared/types/movements';
import type { CadLayout } from '../../../../utils/cadLayoutMath';
import type { RectPiece } from '../../../../utils/calcRemainingRects';

interface KonvaSlabLayerProps {
  cutL: number; cutW: number; cutMode: CutMode;
  remainders: RectPiece[]; markScrap: boolean; layout: CadLayout;
  slabImg: HTMLImageElement | null; scrapImg: HTMLImageElement | null; dragging: boolean;
}

export function KonvaSlabLayer(p: KonvaSlabLayerProps) {
  const { ox, oy, slabPxW, slabPxH, activePxX, activePxY, pxPerCmX, pxPerCmY, cutPxW, cutPxH, gapPx } = p.layout;
  const cutArea = ((p.cutL * p.cutW) / 10000).toFixed(2);
  return (
    <Layer listening={false}>
      <Rect x={ox + 4} y={oy + 6} width={slabPxW} height={slabPxH} cornerRadius={6} fill="rgba(0,0,0,0.48)" />
      {p.remainders.map((r, i) => {
        const rx = activePxX + r.x * pxPerCmX + (r.x > 0 ? gapPx : 0), ry = activePxY + r.y * pxPerCmY + (r.y > 0 ? gapPx : 0);
        const rw = Math.max(0, r.lengthCm * pxPerCmX - (r.x > 0 ? gapPx : 0)), rh = Math.max(0, r.widthCm * pxPerCmY - (r.y > 0 ? gapPx : 0));
        const sc = p.markScrap ? '#ef4444' : '#38bdf8';
        return (
          <Group key={i}>
            <Rect x={rx} y={ry} width={rw} height={rh} cornerRadius={5} fill={p.slabImg ? undefined : '#334155'} fillPatternImage={p.slabImg ?? undefined} fillPatternScale={{ x: 0.6, y: 0.6 }} opacity={p.markScrap ? 0.4 : 0.64} stroke={sc} strokeWidth={1.6} dash={[7, 4]} />
            {p.markScrap && p.scrapImg && <Rect x={rx} y={ry} width={rw} height={rh} cornerRadius={5} fillPatternImage={p.scrapImg} />}
            {rw > 56 && rh > 30 && <Label x={rx + rw / 2} y={ry + rh / 2}><Tag fill={p.markScrap ? 'rgba(127,29,29,0.88)' : 'rgba(15,23,42,0.86)'} cornerRadius={9} stroke={sc} strokeWidth={1} /><Text text={`${r.lengthCm}×${r.widthCm} cm`} padding={5} fontSize={10} fontStyle="bold" fill="#f1f5f9" fontFamily="ui-monospace, monospace" align="center" verticalAlign="middle" /></Label>}
          </Group>
        );
      })}
      <Rect x={activePxX} y={activePxY} width={cutPxW} height={cutPxH} cornerRadius={6} fill={p.slabImg ? undefined : '#d6d9d0'} fillPatternImage={p.slabImg ?? undefined} fillPatternScale={{ x: 0.6, y: 0.6 }} stroke={p.dragging ? '#d9ff3b' : '#a8d117'} strokeWidth={p.dragging ? 3.2 : 2.5} shadowColor="#a8d117" shadowBlur={p.dragging ? 16 : 6} shadowOpacity={0.45} />
      <Rect x={activePxX} y={activePxY} width={cutPxW} height={cutPxH} cornerRadius={6} fill="rgba(168,209,23,0.10)" />
      {cutPxW > 76 && cutPxH > 40 && (
        <Group x={activePxX + cutPxW / 2 - 58} y={activePxY + cutPxH / 2 - 20}>
          <Rect width={116} height={40} cornerRadius={10} fill="rgba(11,15,13,0.86)" stroke="rgba(168,209,23,0.5)" strokeWidth={1} />
          <Text width={116} y={7} align="center" text={`${p.cutL} × ${p.cutW} cm`} fontSize={11} fontStyle="bold" fill="#e5f78c" fontFamily="ui-monospace, monospace" />
          <Text width={116} y={23} align="center" text={p.cutMode === '1d' ? `${(p.cutL / 100).toFixed(2)} m` : `${cutArea} m²`} fontSize={9.5} fill="#b8c4bc" fontFamily="ui-monospace, monospace" />
        </Group>
      )}
    </Layer>
  );
}
