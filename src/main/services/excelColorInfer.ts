import type { PatternType } from '../../shared/types/inventory';

const COLOR_HEX_MAP: Array<{ re: RegExp; hex: string }> = [
  { re: /ابيض|أبيض|ثلج|كالاكاتا|ستاتواريو|لؤلؤ|white|snow|calacatta|statuario|pearl/i, hex: '#f1f2ee' },
  { re: /بيج|كريم|عاج|رمل|beige|cream|ivory|sand/i, hex: '#e7dcc8' },
  { re: /اسود|أسود|فحم|جلاكسي|black|charcoal|galaxy|nero/i, hex: '#1c1e21' },
  { re: /رمادي فاتح|سلفر|فضي|light.?gr[ae]y|silver/i, hex: '#c5c9cc' },
  { re: /رمادي|رصاص|خرسان|gr[ae]y|concrete|slate/i, hex: '#868c91' },
  { re: /بني|امبرادور|إمبيرادور|قهو|كاكاو|جوز|brown|emperador|walnut|coffee/i, hex: '#7c5338' },
  { re: /بلوط|اوك|أوك|خشب|عسل|oak|wood|honey|teak/i, hex: '#b88b58' },
  { re: /احمر|أحمر|عناب|نبيذ|red|crimson|burgundy|rosso/i, hex: '#9b2c2c' },
  { re: /ازرق|أزرق|سماو|كحل|blue|navy|azure/i, hex: '#2b5b84' },
  { re: /اخضر|أخضر|زيتون|زمرد|green|emerald|olive|verde/i, hex: '#2d6a4f' },
  { re: /ذهب|اصفر|أصفر|gold|yellow|amber/i, hex: '#c9a24d' },
];

const SECONDARY_HEX_MAP: Array<{ re: RegExp; hex: string }> = [
  { re: /عروق ذهب|ذهبي|gold/i, hex: '#c9a24d' },
  { re: /عروق رماد|رمادي|gr[ae]y/i, hex: '#8a9199' },
  { re: /عروق بيض|أبيض|ابيض|white/i, hex: '#f4f4f0' },
  { re: /عروق سود|أسود|اسود|black/i, hex: '#1c1e21' },
  { re: /احمر|أحمر|red/i, hex: '#b91c1c' },
];

export function inferColorVisual(
  text: string,
  cellHex?: string | null,
): { baseHex: string; secondaryHex: string | null; patternType: PatternType } {
  let baseHex = cellHex && /^#[0-9a-f]{6}$/i.test(cellHex) ? cellHex : '#d8dad3';
  if (baseHex === '#d8dad3') {
    for (const c of COLOR_HEX_MAP) {
      if (c.re.test(text)) { baseHex = c.hex; break; }
    }
  }
  let secondaryHex: string | null = null;
  for (const s of SECONDARY_HEX_MAP) {
    if (s.re.test(text) && s.hex.toLowerCase() !== baseHex.toLowerCase()) {
      secondaryHex = s.hex;
      break;
    }
  }
  let patternType: PatternType = 'solid';
  if (/ترازو|حبيب|جلاكسي|موزاييك|terrazzo|speckl|mosaic|galaxy/i.test(text)) patternType = 'speckled_mosaic';
  else if (/كوارتز|لامع|quartz|sparkle/i.test(text)) patternType = 'quartz';
  else if (/عروق بارز|كالاكاتا|ستاتواريو|bold|calacatta|statuario/i.test(text)) patternType = 'bold_veins';
  else if (/عروق|امبرادور|إمبيرادور|رخام|marble|vein|emperador/i.test(text)) patternType = 'light_veins';
  else if (/خطوط|طولي|خشب|بلوط|جوز|linear|grain|wood|oak|walnut/i.test(text)) patternType = 'linear_grain';
  else if (/مزدوج|قلب|dual|core/i.test(text)) patternType = 'dual_core';

  if (patternType === 'solid') {
    secondaryHex = null;
  } else if (!secondaryHex) {
    secondaryHex = baseHex === '#1c1e21' ? '#d4af37' : baseHex === '#7c5338' ? '#d6bfa9' : '#8a9199';
  }
  return { baseHex, secondaryHex, patternType };
}
