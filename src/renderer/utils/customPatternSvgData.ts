import type { CustomPatternDef } from '../../shared/types/inventory';

export type SvgEl =
  | { tag: 'path'; d: string; stroke?: string; strokeOpacity?: number; strokeWidth?: number; fill?: string; fillOpacity?: number }
  | { tag: 'rect'; x: number; y: number; w: number; h: number; fill: string; fillOpacity?: number; stroke?: string; strokeOpacity?: number; strokeWidth?: number }
  | { tag: 'circle'; cx: number; cy: number; r: number; fill: string; fillOpacity?: number }
  | { tag: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string; fillOpacity?: number }
  | { tag: 'polygon'; points: string; fill?: string; fillOpacity?: number; stroke?: string; strokeOpacity?: number; strokeWidth?: number };

export interface SvgPatternSpec {
  width: number;
  height: number;
  transform?: string;
  elements: SvgEl[];
}

export function buildCustomSvgPatternSpec(def: CustomPatternDef, sec: string, acc: string): SvgPatternSpec {
  const op = Math.max(0.22, Math.min(1, def.intensity / 100));
  const sz = def.density === 3 ? 28 : def.density === 2 ? 44 : 64;
  const xf = `rotate(${def.angleDeg})`;
  const st = def.baseStyle;

  if (st === 'stripes') {
    return {
      width: sz, height: sz, transform: xf,
      elements: [
        { tag: 'rect', x: 0, y: 0, w: Math.max(2, sz * 0.14), h: sz, fill: sec, fillOpacity: op },
        { tag: 'rect', x: sz * 0.5, y: 0, w: Math.max(1.5, sz * 0.09), h: sz, fill: acc, fillOpacity: op * 0.8 },
      ],
    };
  }
  if (st === 'fluted_slats') {
    const w = sz * 0.42;
    return {
      width: sz * 0.84, height: sz, transform: xf,
      elements: [
        { tag: 'rect', x: 0, y: 0, w, h: sz, fill: sec, fillOpacity: op * 0.42 },
        { tag: 'rect', x: w * 0.72, y: 0, w: w * 0.28, h: sz, fill: acc, fillOpacity: op * 0.65 },
        { tag: 'path', d: `M${w},0 V${sz} M${sz * 0.84},0 V${sz}`, stroke: sec, strokeOpacity: op * 0.85, strokeWidth: 1.5 },
      ],
    };
  }
  if (st === 'dual_band') {
    return {
      width: sz * 2, height: sz * 1.4, transform: xf,
      elements: [
        { tag: 'rect', x: 0, y: sz * 0.44, w: sz * 2, h: sz * 0.52, fill: acc, fillOpacity: op * 0.58 },
        { tag: 'path', d: `M0,${sz * 0.28} H${sz * 2} M0,${sz * 1.12} H${sz * 2}`, stroke: sec, strokeOpacity: op * 0.85, strokeWidth: 2 },
        { tag: 'path', d: `M0,${sz * 0.7} H${sz * 2}`, stroke: sec, strokeOpacity: op * 0.35, strokeWidth: 1 },
      ],
    };
  }
  if (st === 'crosshatch') {
    return {
      width: sz, height: sz, transform: xf,
      elements: [
        { tag: 'path', d: `M0,0 V${sz} M0,0 H${sz}`, stroke: sec, strokeOpacity: op * 0.8, strokeWidth: 2 },
        { tag: 'path', d: `M${sz / 2},0 V${sz} M0,${sz / 2} H${sz}`, stroke: acc, strokeOpacity: op * 0.6, strokeWidth: 1.2 },
      ],
    };
  }
  if (st === 'diamond_grid') {
    const h = sz * 0.5;
    return {
      width: sz, height: sz, transform: xf,
      elements: [
        { tag: 'polygon', points: `${h},1 ${sz - 1},${h} ${h},${sz - 1} 1,${h}`, fill: 'none', stroke: sec, strokeOpacity: op * 0.85, strokeWidth: 1.6 },
        { tag: 'circle', cx: h, cy: h, r: Math.max(1.8, sz * 0.06), fill: acc, fillOpacity: op * 0.8 },
      ],
    };
  }
  if (st === 'hexagon') {
    const r = sz * 0.38;
    const hw = r * Math.sqrt(3);
    const h = r * 3;
    const d = `M${hw / 2},0 L${hw},${r * 0.5} L${hw},${r * 1.5} L${hw / 2},${r * 2} L0,${r * 1.5} L0,${r * 0.5} Z M${hw / 2},${r * 2} V${h} M${hw},${r * 1.5} L${hw * 1.5},${r * 2}`;
    return {
      width: hw, height: h, transform: xf,
      elements: [
        { tag: 'path', d, fill: 'none', stroke: sec, strokeOpacity: op * 0.85, strokeWidth: 1.5 },
        { tag: 'circle', cx: hw / 2, cy: r, r: Math.max(1.6, r * 0.14), fill: acc, fillOpacity: op * 0.65 },
      ],
    };
  }
  if (st === 'brick_bond') {
    const h = sz * 0.5;
    return {
      width: sz * 1.4, height: sz, transform: xf,
      elements: [
        { tag: 'rect', x: 1, y: 1, w: sz * 1.4 - 2, h: h - 2, fill: sec, fillOpacity: op * 0.14, stroke: sec, strokeOpacity: op * 0.8, strokeWidth: 1.4 },
        { tag: 'rect', x: 1, y: h + 1, w: sz * 0.7 - 2, h: h - 2, fill: acc, fillOpacity: op * 0.16, stroke: acc, strokeOpacity: op * 0.78, strokeWidth: 1.4 },
        { tag: 'rect', x: sz * 0.7 + 1, y: h + 1, w: sz * 0.7 - 2, h: h - 2, fill: sec, fillOpacity: op * 0.08, stroke: sec, strokeOpacity: op * 0.75, strokeWidth: 1.4 },
      ],
    };
  }
  if (st === 'chevron') {
    return {
      width: sz, height: sz, transform: xf,
      elements: [
        { tag: 'path', d: `M0,${sz * 0.35} L${sz / 2},${sz * 0.05} L${sz},${sz * 0.35}`, fill: 'none', stroke: sec, strokeOpacity: op, strokeWidth: 2.3 },
        { tag: 'path', d: `M0,${sz * 0.85} L${sz / 2},${sz * 0.55} L${sz},${sz * 0.85}`, fill: 'none', stroke: acc, strokeOpacity: op * 0.85, strokeWidth: 2 },
      ],
    };
  }
  if (st === 'herringbone') {
    const h = sz * 0.5;
    return {
      width: sz, height: sz, transform: xf,
      elements: [
        { tag: 'path', d: `M0,0 L${h},${h} L${sz},0 M0,${h} L${h},${sz} L${sz},${h}`, fill: 'none', stroke: sec, strokeOpacity: op * 0.9, strokeWidth: 2 },
        { tag: 'path', d: `M${h},0 V${h} M0,${h} H${h} M${sz / 2},${h} V${sz}`, fill: 'none', stroke: acc, strokeOpacity: op * 0.72, strokeWidth: 1.4 },
      ],
    };
  }
  if (st === 'wood_rings') {
    const w = sz * 1.8;
    const h = sz * 2;
    return {
      width: w, height: h, transform: xf,
      elements: [
        { tag: 'path', d: `M${w * 0.12},0 C${w * 0.2},${h * 0.4} ${w * 0.04},${h * 0.7} ${w * 0.12},${h} M${w * 0.88},0 C${w * 0.8},${h * 0.35} ${w * 0.95},${h * 0.65} ${w * 0.88},${h}`, fill: 'none', stroke: sec, strokeOpacity: op * 0.75, strokeWidth: 1.6 },
        { tag: 'path', d: `M${w * 0.5},${h * 0.1} C${w * 0.75},${h * 0.3} ${w * 0.75},${h * 0.7} ${w * 0.5},${h * 0.9} C${w * 0.25},${h * 0.7} ${w * 0.25},${h * 0.3} ${w * 0.5},${h * 0.1} Z`, fill: 'none', stroke: sec, strokeOpacity: op * 0.9, strokeWidth: 1.8 },
        { tag: 'path', d: `M${w * 0.5},${h * 0.26} C${w * 0.63},${h * 0.38} ${w * 0.63},${h * 0.62} ${w * 0.5},${h * 0.74} C${w * 0.37},${h * 0.62} ${w * 0.37},${h * 0.38} ${w * 0.5},${h * 0.26} Z`, fill: 'none', stroke: acc, strokeOpacity: op * 0.82, strokeWidth: 1.4 },
      ],
    };
  }
  if (st === 'cloudy_onyx') {
    const w = sz * 2.2;
    const h = sz * 1.8;
    return {
      width: w, height: h, transform: xf,
      elements: [
        { tag: 'ellipse', cx: w * 0.28, cy: h * 0.36, rx: w * 0.32, ry: h * 0.24, fill: sec, fillOpacity: op * 0.28 },
        { tag: 'ellipse', cx: w * 0.76, cy: h * 0.68, rx: w * 0.3, ry: h * 0.26, fill: acc, fillOpacity: op * 0.26 },
        { tag: 'ellipse', cx: w * 0.55, cy: h * 0.25, rx: w * 0.2, ry: h * 0.14, fill: acc, fillOpacity: op * 0.22 },
        { tag: 'path', d: `M0,${h * 0.52} Q${w * 0.35},${h * 0.18} ${w * 0.62},${h * 0.54} T${w},${h * 0.45}`, fill: 'none', stroke: sec, strokeOpacity: op * 0.4, strokeWidth: 2 },
      ],
    };
  }
  if (st === 'travertine_bands') {
    const w = sz * 2;
    return {
      width: w, height: sz * 1.1, transform: xf,
      elements: [
        { tag: 'rect', x: 0, y: sz * 0.08, w, h: sz * 0.18, fill: sec, fillOpacity: op * 0.28 },
        { tag: 'rect', x: 0, y: sz * 0.48, w, h: sz * 0.12, fill: acc, fillOpacity: op * 0.34 },
        { tag: 'rect', x: 0, y: sz * 0.82, w, h: sz * 0.09, fill: sec, fillOpacity: op * 0.22 },
        { tag: 'path', d: `M${w * 0.12},${sz * 0.26} H${w * 0.28} M${w * 0.62},${sz * 0.6} H${w * 0.82} M${w * 0.35},${sz * 0.92} H${w * 0.52}`, stroke: acc, strokeOpacity: op * 0.65, strokeWidth: 1.5 },
      ],
    };
  }
  if (st === 'calacatta_crack') {
    const w = sz * 2.2;
    const h = sz * 1.6;
    return {
      width: w, height: h, transform: xf,
      elements: [
        { tag: 'path', d: `M0,${h * 0.22} L${w * 0.28},${h * 0.38} L${w * 0.52},${h * 0.18} L${w * 0.78},${h * 0.56} L${w},${h * 0.44}`, fill: 'none', stroke: sec, strokeOpacity: op * 0.95, strokeWidth: 2.3 },
        { tag: 'path', d: `M${w * 0.28},${h * 0.38} L${w * 0.36},${h * 0.78} L${w * 0.64},${h * 0.95}`, fill: 'none', stroke: acc, strokeOpacity: op * 0.82, strokeWidth: 1.4 },
        { tag: 'path', d: `M${w * 0.52},${h * 0.18} L${w * 0.62},0 M${w * 0.78},${h * 0.56} L${w * 0.92},${h * 0.88}`, fill: 'none', stroke: sec, strokeOpacity: op * 0.55, strokeWidth: 1 },
      ],
    };
  }
  if (st === 'terrazzo') {
    return {
      width: sz, height: sz,
      elements: [
        { tag: 'polygon', points: `${sz * 0.1},${sz * 0.2} ${sz * 0.34},${sz * 0.08} ${sz * 0.28},${sz * 0.36}`, fill: sec, fillOpacity: op },
        { tag: 'polygon', points: `${sz * 0.58},${sz * 0.52} ${sz * 0.88},${sz * 0.62} ${sz * 0.7},${sz * 0.9}`, fill: acc, fillOpacity: op * 0.9 },
        { tag: 'polygon', points: `${sz * 0.7},${sz * 0.14} ${sz * 0.86},${sz * 0.22} ${sz * 0.76},${sz * 0.36}`, fill: sec, fillOpacity: op * 0.7 },
        { tag: 'circle', cx: sz * 0.26, cy: sz * 0.76, r: Math.max(1.8, sz * 0.06), fill: acc, fillOpacity: op * 0.8 },
      ],
    };
  }
  if (st === 'quartz_sparkle') {
    const cx = sz * 0.28; const cy = sz * 0.3; const s1 = Math.max(3, sz * 0.11);
    const dx = sz * 0.74; const dy = sz * 0.72; const s2 = Math.max(2.5, sz * 0.09);
    return {
      width: sz, height: sz,
      elements: [
        { tag: 'path', d: `M${cx},${cy - s1} L${cx + s1 * 0.28},${cy - s1 * 0.28} L${cx + s1},${cy} L${cx + s1 * 0.28},${cy + s1 * 0.28} L${cx},${cy + s1} L${cx - s1 * 0.28},${cy + s1 * 0.28} L${cx - s1},${cy} L${cx - s1 * 0.28},${cy - s1 * 0.28} Z`, fill: acc, fillOpacity: op * 0.92 },
        { tag: 'path', d: `M${dx},${dy - s2} L${dx + s2 * 0.3},${dy - s2 * 0.3} L${dx + s2},${dy} L${dx + s2 * 0.3},${dy + s2 * 0.3} L${dx},${dy + s2} L${dx - s2 * 0.3},${dy + s2 * 0.3} L${dx - s2},${dy} L${dx - s2 * 0.3},${dy - s2 * 0.3} Z`, fill: sec, fillOpacity: op * 0.85 },
        { tag: 'circle', cx: sz * 0.75, cy: sz * 0.22, r: 1.5, fill: sec, fillOpacity: op * 0.72 },
        { tag: 'circle', cx: sz * 0.2, cy: sz * 0.8, r: 1.3, fill: acc, fillOpacity: op * 0.72 },
        { tag: 'circle', cx: sz * 0.5, cy: sz * 0.52, r: 1.2, fill: sec, fillOpacity: op * 0.55 },
      ],
    };
  }
  if (st === 'dots') {
    return {
      width: sz, height: sz,
      elements: [
        { tag: 'circle', cx: sz * 0.25, cy: sz * 0.25, r: 2.3, fill: sec, fillOpacity: op },
        { tag: 'circle', cx: sz * 0.75, cy: sz * 0.72, r: 1.9, fill: acc, fillOpacity: op * 0.85 },
      ],
    };
  }
  // diagonal_veins / wavy_veins
  return {
    width: sz * 2.2, height: sz * 1.4, transform: xf,
    elements: [
      { tag: 'path', d: `M0,${sz * 0.3} Q${sz * 0.55},0 ${sz * 1.1},${sz * 0.35} T${sz * 2.2},${sz * 0.3}`, fill: 'none', stroke: sec, strokeOpacity: op, strokeWidth: st === 'wavy_veins' ? 2.8 : 2 },
      { tag: 'path', d: `M0,${sz * 0.95} Q${sz * 0.55},${sz * 1.3} ${sz * 1.1},${sz * 0.9} T${sz * 2.2},${sz * 0.95}`, fill: 'none', stroke: acc, strokeOpacity: op * 0.85, strokeWidth: 1.6 },
    ],
  };
}
