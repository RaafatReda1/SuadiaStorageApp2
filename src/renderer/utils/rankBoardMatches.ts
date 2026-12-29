import type { BoardWithStock } from '../../shared/types/inventory';
import { fuzzyMatchArabic, normalizeArabic } from './normalizeArabic';

export interface RankedBoardMatch {
  board: BoardWithStock;
  score: number;
  reasonAr: string;
}

export function rankBoardMatches(
  boards: BoardWithStock[],
  rawQuery: string,
): RankedBoardMatch[] {
  const q = normalizeArabic(rawQuery);
  if (!q) {
    const low = boards.filter((b) => b.status !== 'متوفر');
    const rest = boards.filter((b) => b.status === 'متوفر');
    return [
      ...low.map((board) => ({ board, score: 80, reasonAr: 'يحتاج إعادة طلب' })),
      ...rest.map((board) => ({ board, score: 10, reasonAr: board.categoryName })),
    ].slice(0, 6);
  }

  const ranked: RankedBoardMatch[] = [];
  for (const board of boards) {
    const sku = normalizeArabic(board.skuCode);
    const name = normalizeArabic(board.name);
    const varNames = (board.variants ?? []).map((v) => v.variantName).join(' ');
    const meta = `${board.name} ${board.skuCode} ${board.categoryName} ${board.color?.primaryName ?? ''} ${varNames} ${board.materialType === 'wood' ? 'خشب بلوط جوز' : 'رخام كوارتز'}`;
    let score = 0;
    let reasonAr = '';

    if (sku === q) {
      score = 100;
      reasonAr = 'تطابق كود';
    } else if (sku.startsWith(q)) {
      score = 75;
      reasonAr = 'كود مطابق';
    } else if (name.startsWith(q)) {
      score = 65;
      reasonAr = 'أقرب تطابق';
    } else if (name.includes(q)) {
      score = 50;
      reasonAr = 'تطابق الاسم';
    } else if (fuzzyMatchArabic(q, meta)) {
      score = 35;
      reasonAr = 'تطابق لون / فئة';
    }

    if (score > 0) {
      ranked.push({ board, score, reasonAr });
    }
  }

  return ranked.sort((a, b) => b.score - a.score).slice(0, 6);
}
