import type {
  BuiltInPatternType,
  ColorSurface,
  CustomPatternBaseStyle,
  CustomPatternDef,
} from '../../shared/types/inventory';

export type CustomStyleCategory = 'marble' | 'wood' | 'geometric';

export const BUILTIN_PATTERNS: Array<{
  id: BuiltInPatternType;
  labelAr: string;
  hintAr: string;
}> = [
  { id: 'solid', labelAr: 'سادة', hintAr: 'لون موحد بدون عروق' },
  { id: 'linear_grain', labelAr: 'خطي / خشبي', hintAr: 'ألياف وخطوط طولية' },
  { id: 'light_veins', labelAr: 'عروق خفيفة', hintAr: 'تموجات رقيقة ناعمة' },
  { id: 'bold_veins', labelAr: 'عروق بارزة', hintAr: 'عروق رخام واضحة' },
  { id: 'speckled_mosaic', labelAr: 'حبيبي / موزاييك', hintAr: 'توزيع ترازو وحبيبات' },
  { id: 'quartz', labelAr: 'كوارتز', hintAr: 'نقاط دقيقة لامعة' },
  { id: 'dual_core', labelAr: 'لون مزدوج', hintAr: 'شريط أو قلب داخلي' },
];

export const CUSTOM_STYLE_CATEGORIES: Array<{
  id: 'all' | CustomStyleCategory;
  labelAr: string;
}> = [
  { id: 'all', labelAr: 'الكل (18)' },
  { id: 'marble', labelAr: 'رخام وحجر' },
  { id: 'wood', labelAr: 'خشب ومعماري' },
  { id: 'geometric', labelAr: 'هندسي وبريق' },
];

export const CUSTOM_BASE_STYLES: Array<{
  id: CustomPatternBaseStyle;
  labelAr: string;
  category: CustomStyleCategory;
}> = [
  { id: 'diagonal_veins', labelAr: 'عروق مائلة', category: 'marble' },
  { id: 'wavy_veins', labelAr: 'موجات طبيعية', category: 'marble' },
  { id: 'calacatta_crack', labelAr: 'تشققات كالاكاتا', category: 'marble' },
  { id: 'cloudy_onyx', labelAr: 'سحب أونيكس', category: 'marble' },
  { id: 'travertine_bands', labelAr: 'طبقات ترافرتين', category: 'marble' },
  { id: 'terrazzo', labelAr: 'ترازو موزاييك', category: 'marble' },
  { id: 'wood_rings', labelAr: 'حلقات خشب طبيعي', category: 'wood' },
  { id: 'fluted_slats', labelAr: 'شرائح مخدّدة', category: 'wood' },
  { id: 'herringbone', labelAr: 'باركيه متداخل', category: 'wood' },
  { id: 'chevron', labelAr: 'متعرج (شيفرون)', category: 'wood' },
  { id: 'stripes', labelAr: 'خطوط متوازية', category: 'wood' },
  { id: 'dual_band', labelAr: 'قلب مزدوج', category: 'wood' },
  { id: 'crosshatch', labelAr: 'شبكة متقاطعة', category: 'geometric' },
  { id: 'diamond_grid', labelAr: 'معينات هندسية', category: 'geometric' },
  { id: 'hexagon', labelAr: 'خلايا سداسية', category: 'geometric' },
  { id: 'brick_bond', labelAr: 'رصّ حجري', category: 'geometric' },
  { id: 'quartz_sparkle', labelAr: 'بريق كوارتز لامع', category: 'geometric' },
  { id: 'dots', labelAr: 'نقاط دقيقة', category: 'geometric' },
];

export const QUICK_SWATCH_COLORS: string[] = [
  '#F5F5F0', '#EAE2D3', '#D2D6DB', '#8D959E',
  '#3A3F45', '#17191C', '#C8A24A', '#9A6B3E',
  '#B88D5E', '#5B3E2B', '#A83232', '#3F5C75',
];

export function parseCustomPattern(color: ColorSurface | null): CustomPatternDef | null {
  if (!color?.variantsJson) return null;
  try {
    const parsed = JSON.parse(color.variantsJson) as { customPattern?: CustomPatternDef };
    return parsed?.customPattern?.baseStyle ? parsed.customPattern : null;
  } catch {
    return null;
  }
}

export function getPatternLabelAr(
  color: ColorSurface | null,
  customPatterns: CustomPatternDef[] = [],
): string {
  if (!color) return 'سادة';
  if (color.patternType === 'custom_image') return 'صورة عينة مرفوعة';
  const builtin = BUILTIN_PATTERNS.find((p) => p.id === color.patternType);
  if (builtin) return builtin.labelAr;
  const embedded = parseCustomPattern(color);
  if (embedded?.nameAr) return embedded.nameAr;
  const saved = customPatterns.find((p) => p.id === color.patternType);
  return saved?.nameAr ?? 'نمط مخصص';
}
