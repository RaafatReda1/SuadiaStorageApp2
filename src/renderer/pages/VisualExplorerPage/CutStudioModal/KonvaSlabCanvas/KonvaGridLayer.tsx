import { Arrow, Group, Layer, Line, Rect, Text } from 'react-konva';
import type { CadLayout } from '../../../../utils/cadLayoutMath';

interface KonvaGridLayerProps {
  stageW: number; stageH: number; sourceL: number; sourceW: number; layout: CadLayout;
}

export function KonvaGridLayer({ stageW, stageH, sourceL, sourceW, layout }: KonvaGridLayerProps) {
  const { ox, oy, slabPxW, slabPxH, pxPerCmX, pxPerCmY } = layout;
  const xStep = sourceL > 260 ? 50 : 25;
  const yStep = sourceW > 140 ? 50 : 25;
  const xTicks: number[] = [];
  for (let v = 0; v < sourceL; v += xStep) xTicks.push(v);
  xTicks.push(sourceL);
  const yTicks: number[] = [];
  for (let v = 0; v < sourceW; v += yStep) yTicks.push(v);
  yTicks.push(sourceW);
  const gridX: number[] = [];
  for (let x = 0; x <= stageW; x += 24) gridX.push(x);
  const gridY: number[] = [];
  for (let y = 0; y <= stageH; y += 24) gridY.push(y);

  return (
    <Layer listening={false}>
      <Rect x={0} y={0} width={stageW} height={stageH} fill="#0b0f0d" />
      {gridX.map((x, i) => <Line key={`gx${i}`} points={[x, 0, x, stageH]} stroke={i % 4 === 0 ? 'rgba(168,209,23,0.08)' : 'rgba(255,255,255,0.03)'} strokeWidth={1} />)}
      {gridY.map((y, i) => <Line key={`gy${i}`} points={[0, y, stageW, y]} stroke={i % 4 === 0 ? 'rgba(168,209,23,0.08)' : 'rgba(255,255,255,0.03)'} strokeWidth={1} />)}
      <Line points={[ox, oy - 12, ox + slabPxW, oy - 12]} stroke="#4a5550" strokeWidth={1} />
      {xTicks.map((v) => {
        const px = ox + v * pxPerCmX;
        return <Group key={`xt${v}`}><Line points={[px, oy - 16, px, oy - 6]} stroke="#8c9a92" strokeWidth={1} /><Text x={px - 18} y={oy - 29} width={36} align="center" text={String(v)} fontSize={10} fill="#9ca8a1" fontFamily="ui-monospace, monospace" /></Group>;
      })}
      <Line points={[ox - 12, oy, ox - 12, oy + slabPxH]} stroke="#4a5550" strokeWidth={1} />
      {yTicks.map((v) => {
        const py = oy + v * pxPerCmY;
        return <Group key={`yt${v}`}><Line points={[ox - 16, py, ox - 6, py]} stroke="#8c9a92" strokeWidth={1} /><Text x={ox - 50} y={py - 5} width={32} align="right" text={String(v)} fontSize={10} fill="#9ca8a1" fontFamily="ui-monospace, monospace" /></Group>;
      })}
      <Arrow points={[ox, oy + slabPxH + 22, ox + slabPxW, oy + slabPxH + 22]} pointerAtBeginning pointerAtEnding pointerLength={5} pointerWidth={5} stroke="#5d6e66" fill="#5d6e66" strokeWidth={1} />
      <Rect x={ox + slabPxW / 2 - 48} y={oy + slabPxH + 14} width={96} height={17} cornerRadius={8} fill="#0b0f0d" />
      <Text x={ox + slabPxW / 2 - 48} y={oy + slabPxH + 17} width={96} align="center" text={`${sourceL} × ${sourceW} cm`} fontSize={10} fontStyle="bold" fill="#a7b6ae" fontFamily="ui-monospace, monospace" />
    </Layer>
  );
}
