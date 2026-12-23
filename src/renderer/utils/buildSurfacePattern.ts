import type { CSSProperties } from 'react';
import type { ColorSurface, CustomPatternDef } from '../../shared/types/inventory';
import { parseCustomPattern } from './patternCatalog';

function alphaHex(pct: number): string {
  const v = Math.round(Math.max(0.15, Math.min(1, pct / 100)) * 255);
  return v.toString(16).padStart(2, '0');
}

function buildCustomCss(base: string, sec: string, acc: string, def: CustomPatternDef): CSSProperties {
  const a1 = alphaHex(def.intensity);
  const a2 = alphaHex(Math.round(def.intensity * 0.72));
  const gap = def.density === 3 ? 10 : def.density === 2 ? 18 : 28;
  const ang = def.angleDeg;
  const st = def.baseStyle;
  if (st === 'stripes') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(${ang}deg, transparent 0 ${gap}px, ${sec}${a1} ${gap}px ${gap + 3}px, transparent ${gap + 3}px ${gap * 2}px, ${acc}${a2} ${gap * 2}px ${gap * 2 + 2}px)` };
  if (st === 'fluted_slats') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(${ang}deg, ${sec}${a2} 0 ${gap * 0.45}px, ${acc}${a1} ${gap * 0.45}px ${gap * 0.65}px, transparent ${gap * 0.65}px ${gap}px)` };
  if (st === 'dual_band') return { backgroundColor: base, backgroundImage: `linear-gradient(${ang}deg, transparent 28%, ${sec}${a1} 29% 31%, ${acc}${a1} 36% 64%, ${sec}${a1} 69% 71%, transparent 72%)` };
  if (st === 'crosshatch') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(${ang}deg, transparent 0 ${gap}px, ${sec}${a1} ${gap}px ${gap + 2}px), repeating-linear-gradient(${(ang + 90) % 180}deg, transparent 0 ${gap}px, ${acc}${a2} ${gap}px ${gap + 2}px)` };
  if (st === 'diamond_grid') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(${ang + 45}deg, transparent 0 ${gap}px, ${sec}${a1} ${gap}px ${gap + 1.8}px), repeating-linear-gradient(${ang - 45}deg, transparent 0 ${gap}px, ${acc}${a2} ${gap}px ${gap + 1.8}px)` };
  if (st === 'hexagon') return { backgroundColor: base, backgroundImage: `radial-gradient(circle at 50% 50%, transparent 40%, ${sec}${a1} 42% 46%, transparent 48%)`, backgroundSize: `${gap + 8}px ${gap + 8}px` };
  if (st === 'brick_bond') return { backgroundColor: base, backgroundImage: `linear-gradient(to right, ${sec}${a1} 1.5px, transparent 1.5px), linear-gradient(to bottom, ${acc}${a2} 1.5px, transparent 1.5px)`, backgroundSize: `${gap * 1.4}px ${gap}px` };
  if (st === 'chevron' || st === 'herringbone') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(${ang}deg, ${sec}${a2} 0 3px, transparent 3px ${gap}px), repeating-linear-gradient(${180 - ang}deg, ${acc}${a1} 0 3px, transparent 3px ${gap}px)` };
  if (st === 'dots' || st === 'terrazzo' || st === 'quartz_sparkle') {
    const sz = def.density === 3 ? 12 : def.density === 2 ? 18 : 26;
    const r = st === 'terrazzo' ? 3 : st === 'quartz_sparkle' ? 1.5 : 1.7;
    return { backgroundColor: base, backgroundImage: `radial-gradient(${sec}${a1} ${r}px, transparent ${r}px), radial-gradient(${acc}${a2} ${r * 0.85}px, transparent ${r * 0.85}px)`, backgroundSize: `${sz}px ${sz}px`, backgroundPosition: `0 0, ${sz / 2}px ${sz / 2}px` };
  }
  if (st === 'cloudy_onyx') return { backgroundColor: base, backgroundImage: `radial-gradient(ellipse at 24% 38%, ${sec}${a1} 0%, transparent 48%), radial-gradient(ellipse at 76% 68%, ${acc}${a2} 0%, transparent 50%)` };
  if (st === 'travertine_bands') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(${ang}deg, transparent 0 ${gap * 0.4}px, ${sec}${a2} ${gap * 0.4}px ${gap * 0.72}px, ${acc}${a2} ${gap * 0.72}px ${gap * 0.88}px, transparent ${gap * 0.88}px ${gap * 1.2}px)` };
  if (st === 'wood_rings') return { backgroundColor: base, backgroundImage: `repeating-radial-gradient(ellipse at 50% 50%, transparent 0 ${gap * 0.4}px, ${sec}${a2} ${gap * 0.4}px ${gap * 0.52}px, ${acc}${a2} ${gap * 0.52}px ${gap * 0.6}px)` };
  if (st === 'calacatta_crack') return { backgroundColor: base, backgroundImage: `linear-gradient(${ang + 25}deg, transparent 28%, ${sec}${a1} 29.5%, transparent 31%), linear-gradient(${ang - 35}deg, transparent 58%, ${acc}${a2} 59%, transparent 60.5%)` };
  if (st === 'wavy_veins') return { backgroundColor: base, backgroundImage: `radial-gradient(ellipse at 20% 35%, ${sec}${a1} 0%, transparent 45%), radial-gradient(ellipse at 78% 68%, ${acc}${a2} 0%, transparent 48%), linear-gradient(${ang}deg, transparent 42%, ${sec}${a2} 45%, transparent 48%)` };
  return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(${ang}deg, transparent 0 ${gap + 4}px, ${sec}${a1} ${gap + 5}px ${gap + 7}px, transparent ${gap + 8}px ${gap * 2 + 6}px, ${acc}${a2} ${gap * 2 + 7}px ${gap * 2 + 9}px)` };
}

export function buildSurfacePattern(color: ColorSurface | null): CSSProperties {
  if (!color) return { backgroundColor: '#d8dad3' };
  const base = color.baseHex || '#d8dad3';
  const sec = color.secondaryHex || '#9aa09a';
  const acc = color.accentHex || sec;
  if (color.patternType === 'custom_image' && color.swatchImagePath) {
    return { backgroundColor: base, backgroundImage: `url("${color.swatchImagePath}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
  }
  const custom = parseCustomPattern(color);
  if (custom) return buildCustomCss(base, sec, acc, custom);
  if (color.patternType === 'linear_grain') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(90deg, transparent 0 8px, ${sec}44 8px 10px, transparent 10px 18px, ${acc}33 18px 20px)` };
  if (color.patternType === 'bold_veins') return { backgroundColor: base, backgroundImage: `linear-gradient(128deg, transparent 18%, ${sec}77 20%, transparent 23%, transparent 54%, ${acc}88 55%, transparent 58%, transparent 78%, ${sec}66 80%, transparent 83%), linear-gradient(35deg, transparent 30%, ${sec}44 31.5%, transparent 33%)` };
  if (color.patternType === 'light_veins') return { backgroundColor: base, backgroundImage: `linear-gradient(135deg, transparent 28%, ${sec}55 30%, transparent 33%, transparent 66%, ${acc}44 68%, transparent 71%)` };
  if (color.patternType === 'speckled_mosaic') return { backgroundColor: base, backgroundImage: `radial-gradient(${acc}bb 1.6px, transparent 1.6px), radial-gradient(${sec}aa 2.2px, transparent 2.2px)`, backgroundSize: '18px 18px', backgroundPosition: '0 0, 9px 9px' };
  if (color.patternType === 'quartz') return { backgroundColor: base, backgroundImage: `radial-gradient(${acc}88 1px, transparent 1px), radial-gradient(${sec}55 1.4px, transparent 1.4px)`, backgroundSize: '12px 12px', backgroundPosition: '0 0, 6px 6px' };
  if (color.patternType === 'dual_core') return { backgroundColor: base, backgroundImage: `repeating-linear-gradient(0deg, ${base} 0 12px, ${sec}88 12px 14px), linear-gradient(90deg, ${base} 0 38%, ${acc} 38% 62%, ${base} 62%)` };
  return { backgroundColor: base };
}
