import type { InquiryFilter } from '../../shared/types/reports';
import { toLatinDigits } from './toLatinDigits';

export function parseArabicInquiry(raw: string): InquiryFilter {
  const text = toLatinDigits(raw).trim();
  const filter: InquiryFilter = {};
  let remainder = text;

  const meterMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:متر|م\b)/);
  if (meterMatch) {
    filter.minLengthCm = Math.round(Number(meterMatch[1]) * 100);
    remainder = remainder.replace(meterMatch[0], '');
  }
  const cmMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:سم|سنتيمتر)/);
  if (cmMatch) {
    filter.minLengthCm = Math.round(Number(cmMatch[1]));
    remainder = remainder.replace(cmMatch[0], '');
  }

  if (/بواقي|مقصوص|جزئ/.test(remainder)) {
    filter.stockKind = 'partial';
    remainder = remainder.replace(/بواقي|مقصوصة|مقصوص|جزئية|جزئي/g, '');
  }
  if (/منخفض|قليل|اطلب/.test(remainder)) {
    filter.status = 'منخفض - اطلب';
    remainder = remainder.replace(/أصناف|اصناف|منخفضة|منخفض|قليل|اطلب/g, '');
  }
  if (/نفذ|منتهي/.test(remainder)) {
    filter.status = 'نفذ';
    remainder = remainder.replace(/نفذ|منتهي|منتهية/g, '');
  }
  if (/رخام|كوارتز/.test(remainder)) {
    filter.materialType = 'marble';
  } else if (/خشب|بلوط|جوز/.test(remainder)) {
    filter.materialType = 'wood';
  }

  const cleaned = remainder
    .replace(/أكبر من|اكبر من|أطول من|اطول من|فوق|على الأقل|متوفر|ألواح|الواح|كم|عندي|في/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned) filter.text = cleaned;
  return filter;
}
