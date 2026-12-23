import type { CSSProperties } from 'react';
import type { ColorSurface } from '../../shared/types/inventory';

export function buildSurfacePattern(color: ColorSurface | null): CSSProperties {
  if (!color) {
    return { backgroundColor: '#d8dad3' };
  }
  const base = color.baseHex || '#d8dad3';
  const sec = color.secondaryHex || '#9aa09a';
  const acc = color.accentHex || sec;

  if (color.patternType === 'custom_image' && color.swatchImagePath) {
    return {
      backgroundColor: base,
      backgroundImage: `url("${color.swatchImagePath}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  }
  if (color.patternType === 'linear_grain') {
    return {
      backgroundColor: base,
      backgroundImage: `repeating-linear-gradient(90deg, transparent 0 8px, ${sec}44 8px 10px, transparent 10px 18px, ${acc}33 18px 20px)`,
    };
  }
  if (color.patternType === 'bold_veins') {
    return {
      backgroundColor: base,
      backgroundImage: `linear-gradient(128deg, transparent 18%, ${sec}77 20%, transparent 23%, transparent 54%, ${acc}88 55%, transparent 58%, transparent 78%, ${sec}66 80%, transparent 83%), linear-gradient(35deg, transparent 30%, ${sec}44 31.5%, transparent 33%)`,
    };
  }
  if (color.patternType === 'light_veins') {
    return {
      backgroundColor: base,
      backgroundImage: `linear-gradient(135deg, transparent 28%, ${sec}55 30%, transparent 33%, transparent 66%, ${acc}44 68%, transparent 71%)`,
    };
  }
  if (color.patternType === 'speckled_mosaic') {
    return {
      backgroundColor: base,
      backgroundImage: `radial-gradient(${acc}bb 1.6px, transparent 1.6px), radial-gradient(${sec}aa 2.2px, transparent 2.2px)`,
      backgroundSize: '18px 18px',
      backgroundPosition: '0 0, 9px 9px',
    };
  }
  if (color.patternType === 'quartz') {
    return {
      backgroundColor: base,
      backgroundImage: `radial-gradient(${acc}88 1px, transparent 1px), radial-gradient(${sec}55 1.4px, transparent 1.4px)`,
      backgroundSize: '12px 12px',
      backgroundPosition: '0 0, 6px 6px',
    };
  }
  if (color.patternType === 'dual_core') {
    return {
      backgroundColor: base,
      backgroundImage: `repeating-linear-gradient(0deg, ${base} 0 12px, ${sec}88 12px 14px), linear-gradient(90deg, ${base} 0 38%, ${acc} 38% 62%, ${base} 62%)`,
    };
  }
  return { backgroundColor: base };
}
