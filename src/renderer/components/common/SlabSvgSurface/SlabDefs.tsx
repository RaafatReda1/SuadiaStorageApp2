import type { ColorSurface } from '../../../../shared/types/inventory';
import { parseCustomPattern } from '../../../utils/patternCatalog';
import { CustomSlabPattern } from './CustomSlabPattern';

export function SlabDefs({ id, color }: { id: string; color: ColorSurface | null }) {
  const base = color?.baseHex || '#e2e4df'; const sec = color?.secondaryHex || '#9aa09a'; const acc = color?.accentHex || sec;
  const pt = color?.patternType || 'solid'; const custom = parseCustomPattern(color);
  if (custom) return <CustomSlabPattern id={id} base={base} sec={sec} acc={acc} def={custom} />;

  if (pt === 'custom_image' && color?.swatchImagePath) {
    return <pattern id={id} width="1" height="1" patternContentUnits="objectBoundingBox"><image href={color.swatchImagePath} width="1" height="1" preserveAspectRatio="xMidYMid slice" /></pattern>;
  }
  if (pt === 'linear_grain') {
    return <pattern id={id} width="32" height="60" patternUnits="userSpaceOnUse">
      <rect width="32" height="60" fill={base} />
      <path d="M4,0 C8,20 2,40 6,60 M13,0 C10,20 17,40 12,60 M24,0 C28,22 20,42 26,60" stroke={sec} strokeOpacity="0.42" strokeWidth="1.8" fill="none" />
      <path d="M9,0 C11,22 7,38 9,60 M20,0 C18,22 22,40 19,60" stroke={acc} strokeOpacity="0.28" strokeWidth="1" fill="none" />
    </pattern>;
  }
  if (pt === 'bold_veins' || pt === 'light_veins') {
    const op = pt === 'bold_veins' ? 0.68 : 0.34;
    return <pattern id={id} width="180" height="110" patternUnits="userSpaceOnUse">
      <rect width="180" height="110" fill={base} />
      <path d="M-10,22 C35,5 58,48 96,30 C134,12 152,58 190,42" stroke={sec} strokeOpacity={op} strokeWidth={pt === 'bold_veins' ? 2.6 : 1.4} fill="none" />
      <path d="M-10,78 C28,62 66,95 104,68 C142,41 162,88 190,74" stroke={acc} strokeOpacity={op * 0.85} strokeWidth={pt === 'bold_veins' ? 2 : 1.1} fill="none" />
      <path d="M32,0 C48,30 62,48 82,110" stroke={sec} strokeOpacity={op * 0.55} strokeWidth="0.9" fill="none" />
    </pattern>;
  }
  if (pt === 'speckled_mosaic' || pt === 'quartz') {
    return <pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse">
      <rect width="44" height="44" fill={base} />
      <polygon points="6,6 13,4 11,11" fill={sec} fillOpacity={pt === 'quartz' ? 0.45 : 0.78} />
      <polygon points="28,10 34,14 29,19 25,14" fill={acc} fillOpacity={pt === 'quartz' ? 0.5 : 0.82} />
      <circle cx="16" cy="28" r={pt === 'quartz' ? 1.3 : 2.6} fill={sec} fillOpacity="0.65" />
      <polygon points="34,30 40,28 38,37" fill={sec} fillOpacity="0.55" />
      <circle cx="8" cy="36" r="1.4" fill={acc} fillOpacity="0.72" />
    </pattern>;
  }
  if (pt === 'dual_core') {
    return <pattern id={id} width="90" height="44" patternUnits="userSpaceOnUse">
      <rect width="90" height="44" fill={base} />
      <rect x="0" y="14" width="90" height="16" fill={acc} fillOpacity="0.52" />
      <path d="M0,7 H90 M0,37 H90" stroke={sec} strokeOpacity="0.65" strokeWidth="1.8" />
      <path d="M0,22 H90" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" />
    </pattern>;
  }
  return <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill={base} /></pattern>;
}