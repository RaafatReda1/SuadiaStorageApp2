import type { CustomPatternDef } from '../../../../shared/types/inventory';
import { buildCustomSvgPatternSpec } from '../../../utils/customPatternSvgData';

interface CustomSlabPatternProps {
  id: string; base: string; sec: string; acc: string; def: CustomPatternDef;
}

export function CustomSlabPattern({ id, base, sec, acc, def }: CustomSlabPatternProps) {
  const spec = buildCustomSvgPatternSpec(def, sec, acc);
  return (
    <pattern id={id} width={spec.width} height={spec.height} patternUnits="userSpaceOnUse" patternTransform={spec.transform}>
      <rect width={spec.width} height={spec.height} fill={base} />
      {spec.elements.map((el, i) => {
        if (el.tag === 'path') {
          return <path key={i} d={el.d} fill={el.fill ?? 'none'} fillOpacity={el.fillOpacity} stroke={el.stroke} strokeOpacity={el.strokeOpacity} strokeWidth={el.strokeWidth} />;
        }
        if (el.tag === 'rect') {
          return <rect key={i} x={el.x} y={el.y} width={el.w} height={el.h} fill={el.fill} fillOpacity={el.fillOpacity} stroke={el.stroke} strokeOpacity={el.strokeOpacity} strokeWidth={el.strokeWidth} />;
        }
        if (el.tag === 'circle') {
          return <circle key={i} cx={el.cx} cy={el.cy} r={el.r} fill={el.fill} fillOpacity={el.fillOpacity} />;
        }
        if (el.tag === 'ellipse') {
          return <ellipse key={i} cx={el.cx} cy={el.cy} rx={el.rx} ry={el.ry} fill={el.fill} fillOpacity={el.fillOpacity} />;
        }
        return <polygon key={i} points={el.points} fill={el.fill ?? 'none'} fillOpacity={el.fillOpacity} stroke={el.stroke} strokeOpacity={el.strokeOpacity} strokeWidth={el.strokeWidth} />;
      })}
    </pattern>
  );
}
