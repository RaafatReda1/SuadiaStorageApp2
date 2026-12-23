import { Group, Label, Layer, Line, Rect, Tag, Text } from 'react-konva';
import type { BoardPiece, ShapeRect } from '../../../../../shared/types/inventory';
import type { CadLayout } from '../../../../utils/cadLayoutMath';

interface KonvaVoidOverlayProps {
  voids: ShapeRect[];
  siblings: BoardPiece[];
  slabImg: HTMLImageElement | null;
  layout: CadLayout;
  onSelectSibling?: (piece: BoardPiece) => void;
}

export function KonvaVoidOverlay({ voids, siblings, slabImg, layout, onSelectSibling }: KonvaVoidOverlayProps) {
  const { ox, oy, pxPerCmX, pxPerCmY } = layout;
  return (
    <Layer>
      {voids.map((v, i) => {
        const vx = ox + v.x * pxPerCmX, vy = oy + v.y * pxPerCmY, vw = v.lengthCm * pxPerCmX, vh = v.widthCm * pxPerCmY;
        return (
          <Group key={`void-${i}`} listening={false}>
            <Rect x={vx} y={vy} width={vw} height={vh} cornerRadius={4} fill="#060807" stroke="rgba(239,68,68,0.65)" strokeWidth={1.6} dash={[6, 4]} />
            <Line points={[vx + 4, vy + 4, vx + vw - 4, vy + vh - 4]} stroke="rgba(239,68,68,0.34)" strokeWidth={1.2} />
            <Line points={[vx + vw - 4, vy + 4, vx + 4, vy + vh - 4]} stroke="rgba(239,68,68,0.34)" strokeWidth={1.2} />
            {vw > 64 && vh > 26 && <Label x={vx + vw / 2} y={vy + vh / 2}><Tag fill="rgba(127,29,29,0.85)" cornerRadius={7} stroke="rgba(239,68,68,0.55)" strokeWidth={1} /><Text text={`فراغ ${v.lengthCm}×${v.widthCm}`} padding={4} fontSize={9.5} fontStyle="bold" fill="#fecaca" fontFamily="ui-monospace, monospace" /></Label>}
          </Group>
        );
      })}
      {siblings.map((sib) => {
        const r = sib.shapeMeta?.pieceRect;
        if (!r) return null;
        const sx = ox + r.x * pxPerCmX, sy = oy + r.y * pxPerCmY, sw = r.lengthCm * pxPerCmX, sh = r.widthCm * pxPerCmY;
        return (
          <Group key={`sib-${sib.id}`} onClick={() => onSelectSibling?.(sib)} onTap={() => onSelectSibling?.(sib)} onMouseEnter={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = 'pointer'; }} onMouseLeave={(e) => { const c = e.target.getStage()?.container(); if (c) c.style.cursor = 'default'; }}>
            <Rect x={sx} y={sy} width={sw} height={sh} cornerRadius={5} fill={slabImg ? undefined : '#475569'} fillPatternImage={slabImg ?? undefined} fillPatternScale={{ x: 0.6, y: 0.6 }} opacity={0.72} stroke="#38bdf8" strokeWidth={1.6} dash={[5, 4]} />
            {sw > 70 && sh > 26 && <Label x={sx + sw / 2} y={sy + sh / 2}><Tag fill="rgba(15,23,42,0.86)" cornerRadius={8} stroke="#38bdf8" strokeWidth={1} /><Text text={`باقي ${r.lengthCm}×${r.widthCm} (اضغط للقص)`} padding={4} fontSize={9} fontStyle="bold" fill="#bae6fd" fontFamily="ui-monospace, monospace" /></Label>}
          </Group>
        );
      })}
    </Layer>
  );
}
