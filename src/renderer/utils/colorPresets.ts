import type { PatternType } from '../../shared/types/inventory';

export interface ColorPreset {
  name: string;
  patternType: PatternType;
  baseHex: string;
  secondaryHex: string;
  accentHex: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  { name: 'كالاكاتا ذهبي', patternType: 'bold_veins', baseHex: '#F4F3EE', secondaryHex: '#B6B0A4', accentHex: '#C59D3C' },
  { name: 'ستاتواريو رمادي', patternType: 'bold_veins', baseHex: '#F2F3F5', secondaryHex: '#7A838E', accentHex: '#48505A' },
  { name: 'أسود جلاكسي', patternType: 'speckled_mosaic', baseHex: '#181A1D', secondaryHex: '#3B424D', accentHex: '#D4AF37' },
  { name: 'أسود خطي بعروق حمراء', patternType: 'dual_core', baseHex: '#1B1C1E', secondaryHex: '#34363A', accentHex: '#B62D2D' },
  { name: 'بلوط طبيعي خطي', patternType: 'linear_grain', baseHex: '#B88D5E', secondaryHex: '#845D35', accentHex: '#D8B58A' },
  { name: 'جوز داكن', patternType: 'linear_grain', baseHex: '#5B3E2B', secondaryHex: '#3A2618', accentHex: '#8E6748' },
  { name: 'ترازو أبيض موزاييك', patternType: 'speckled_mosaic', baseHex: '#ECECE8', secondaryHex: '#788088', accentHex: '#B59466' },
  { name: 'كوارتز لؤلؤي', patternType: 'quartz', baseHex: '#E6E7E3', secondaryHex: '#C2C6C0', accentHex: '#FFFFFF' },
];
