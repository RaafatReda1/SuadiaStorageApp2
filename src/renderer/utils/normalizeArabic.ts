export function normalizeArabic(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

const SYNONYMS: Record<string, string[]> = {
  اح: ['احمر', 'جولد', 'ذهب', 'بني', 'نبيذ'],
  احمر: ['احمر', 'نبيذ', 'وردي', 'عنابي', 'red'],
  اس: ['اسود', 'جلاكسي', 'black'],
  اب: ['ابيض', 'ثلجي', 'ستاتواريو', 'لؤلؤي', 'white'],
  رم: ['رمادي', 'خرساني', 'grey', 'gray'],
  بي: ['بيج', 'كريمي', 'بني', 'beige'],
  ذه: ['ذهب', 'جولد', 'كالاكاتا', 'gold'],
  خ: ['خشب', 'بلوط', 'جوز', 'wood', 'oak'],
  ر: ['رخام', 'كوارتز', 'ساده', 'عروق', 'marble'],
};

export function fuzzyMatchArabic(query: string, target: string): boolean {
  const q = normalizeArabic(query);
  if (!q) return true;
  const hay = normalizeArabic(target);
  return q.split(/\s+/).every((tok) => {
    if (hay.includes(tok)) return true;
    const extras = SYNONYMS[tok] ?? Object.entries(SYNONYMS).filter(([k]) => tok.startsWith(k) || k.startsWith(tok)).flatMap(([, v]) => v);
    return extras.some((word) => hay.includes(normalizeArabic(word)));
  });
}
