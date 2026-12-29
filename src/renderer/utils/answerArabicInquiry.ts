import type { BoardWithStock } from '../../shared/types/inventory';
import type { DashboardSummary, InquiryFilter } from '../../shared/types/reports';
import { formatCompactCurrency } from './formatCompactCurrency';
import { formatCompactNumber } from './formatCompactNumber';
import { fuzzyMatchArabic, normalizeArabic } from './normalizeArabic';
import { parseArabicInquiry } from './parseArabicInquiry';

export interface LiveInquiryAnswer {
  kind: 'finance' | 'boards' | 'empty';
  headlineAr: string;
  detailAr: string;
  highlights?: { label: string; value: string }[];
  matchedBoards: BoardWithStock[];
  filter: InquiryFilter;
}

export function answerArabicInquiry(
  rawQuery: string,
  boards: BoardWithStock[],
  summary: DashboardSummary,
): LiveInquiryAnswer {
  const q = normalizeArabic(rawQuery);
  if (!q) {
    return { kind: 'empty', headlineAr: '', detailAr: '', matchedBoards: [], filter: {} };
  }

  // 1. Top selling / most profitable board
  if (/اكثر.*مبيع|اعلي.*ربح|افضل.*صنف|الاكثر.*طلبا/.test(q)) {
    const top = summary.topBoardsProfit[0];
    if (!top) {
      return { kind: 'empty', headlineAr: 'لا توجد مبيعات مسجلة بعد', detailAr: 'سجّل حركات منصرف لتظهر الأصناف الأعلى مبيعاً.', matchedBoards: [], filter: {} };
    }
    const boardObj = boards.find((b) => b.id === top.boardId);
    return {
      kind: 'finance',
      headlineAr: `الأعلى إيراداً: ${top.name} (${top.skuCode})`,
      detailAr: `حقق مبيعات بقيمة ${formatCompactCurrency(top.revenue)} وربحاً تقديرياً ${formatCompactCurrency(top.profit)} من ${top.qtySold} لوح/وحدة.`,
      highlights: [
        { label: 'الإيرادات', value: formatCompactCurrency(top.revenue) },
        { label: 'الربح التقديري', value: formatCompactCurrency(top.profit) },
        { label: 'الكمية المباعة', value: formatCompactNumber(top.qtySold) },
      ],
      matchedBoards: boardObj ? [boardObj] : [],
      filter: { text: top.skuCode },
    };
  }

  // 2. Top clients / projects
  if (/عميل|عملاء|مشروع|مشاريع/.test(q)) {
    const top = summary.topClients[0];
    return {
      kind: 'finance',
      headlineAr: top ? `أكبر عميل / مشروع: ${top.name}` : 'لا توجد بيانات عملاء بعد',
      detailAr: top
        ? `إجمالي مشترياته ${formatCompactCurrency(top.totalValue)} عبر ${top.count} فاتورة/أمر صرف.`
        : 'سجّل مبيعات مرتبطة بعملاء لعرض التحليل.',
      highlights: summary.topClients.slice(0, 3).map((c) => ({
        label: c.name,
        value: formatCompactCurrency(c.totalValue),
      })),
      matchedBoards: [],
      filter: {},
    };
  }

  // 3. Financial summary: profit, revenue, purchases, cashflow
  if (/ربح|ارباح|ايراد|مبيع|تدفق|نقد|مشتري|صرف/.test(q)) {
    return {
      kind: 'finance',
      headlineAr: `صافي الربح التقديري: ${formatCompactCurrency(summary.totalProfit)} (هامش ${summary.profitMarginPct}%)`,
      detailAr: `الإيرادات ${formatCompactCurrency(summary.totalRevenue)} مقابل مشتريات ${formatCompactCurrency(summary.totalPurchases)} — صافي التدفق النقدي ${formatCompactCurrency(summary.netCashflow)}.`,
      highlights: [
        { label: 'الإيرادات', value: formatCompactCurrency(summary.totalRevenue) },
        { label: 'المشتريات', value: formatCompactCurrency(summary.totalPurchases) },
        { label: 'صافي الربح', value: formatCompactCurrency(summary.totalProfit) },
        { label: 'التدفق النقدي', value: formatCompactCurrency(summary.netCashflow) },
      ],
      matchedBoards: [],
      filter: {},
    };
  }

  // 4. Overall warehouse summary
  if (/قيمه المخزون|ملخص|اجمالي المخزون/.test(q)) {
    return {
      kind: 'finance',
      headlineAr: `قيمة المخزون الحالية: ${formatCompactCurrency(summary.totalInventoryValue)}`,
      detailAr: `لديك ${summary.totalWholeBoards} لوح كامل و ${summary.totalPartialPieces} باقي مقصوص عبر ${summary.totalSkus} صنف مسجل.`,
      highlights: [
        { label: 'الألواح الكاملة', value: String(summary.totalWholeBoards) },
        { label: 'البواقي المقصوصة', value: String(summary.totalPartialPieces) },
        { label: 'منخفض / نفذ', value: String(summary.lowStockCount + summary.outOfStockCount) },
      ],
      matchedBoards: boards.slice(0, 4),
      filter: {},
    };
  }

  // 4b. Remaining length (1D) or surface (2D) calculator query + variant lookup
  if (/متبق|طول|مساح|متر|باقي|لون|الوان/.test(q) && !/بواقي/.test(q)) {
    const cleaned = q
      .replace(/كم|ما هو|ما هي|الطول|المساحه|المتبقي|متبقي|الباقي|باقي|من|لوح|متر|امتار|مربع|طولي|في|عن|اجمالي|كل|الصنف|لون|الوان|متوفر|؟|\?/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const target = cleaned
      ? boards.filter((b) =>
          fuzzyMatchArabic(
            cleaned,
            `${b.skuCode} ${b.name} ${b.categoryName} ${b.color?.primaryName ?? ''} ${(b.variants ?? []).map((v) => v.variantName).join(' ')}`,
          ),
        )
      : boards;
    if (target.length > 0) {
      const totalM = Number(target.reduce((s, b) => s + b.totalAvailableMeters1d, 0).toFixed(2));
      const totalWhole = target.reduce((s, b) => s + b.wholeQty, 0);
      const single = target.length === 1 ? target[0] : null;
      const singleVars = single?.variants ?? [];
      const variantMatches = cleaned
        ? target.flatMap((b) =>
            (b.variants ?? [])
              .filter((v) => fuzzyMatchArabic(cleaned, v.variantName))
              .map((v) => ({ label: `${b.name} — ${v.variantName}`, value: `${v.totalMeters} م` })),
          )
        : [];
      const varDetail = single && singleVars.length > 0
        ? `تفصيل الألوان: ${singleVars.map((v) => `${v.variantName} (${v.totalMeters} م)`).join(' • ')}.`
        : variantMatches.length > 0
          ? `المتوفر من اللون المطابق: ${variantMatches.map((x) => `${x.label}: ${x.value}`).join(' • ')}.`
          : `إجمالي الألواح المكافئة: ${totalWhole} لوح عبر ${target.length} صنف.`;
      const varHighlights = single && singleVars.length > 0
        ? singleVars.slice(0, 4).map((v) => ({ label: v.variantName, value: `${v.totalMeters} م` }))
        : variantMatches.length > 0
          ? variantMatches.slice(0, 4)
          : [
              { label: 'إجمالي الطول المتبقي', value: `${totalM} م` },
              { label: 'الألواح المكافئة', value: String(totalWhole) },
            ];
      return {
        kind: 'boards',
        headlineAr: single
          ? `المتبقي من «${single.name}»: ${totalM} م طولي`
          : `إجمالي المتبقي عبر ${target.length} صنف: ${totalM} م طولي`,
        detailAr: varDetail,
        highlights: varHighlights,
        matchedBoards: target.slice(0, 4),
        filter: single ? { text: single.skuCode } : cleaned ? { text: cleaned } : {},
      };
    }
  }

  // 5. Inventory / color / size / low-stock / remnant search
  const filter = parseArabicInquiry(rawQuery);
  const matched = boards.filter((b) => {
    if (filter.materialType && filter.materialType !== 'all' && b.materialType !== filter.materialType) return false;
    if (filter.status && filter.status !== 'all' && b.status !== filter.status) return false;
    const minL = filter.minLengthCm ?? 0;
    const hasWhole = b.wholeQty > 0 && b.lengthCm >= minL;
    const hasPartial = b.partialPieces.some((p) => p.remainingLengthCm >= minL);
    if (filter.stockKind === 'partial' && !hasPartial) return false;
    if (filter.stockKind === 'whole' && !hasWhole) return false;
    if (minL > 0 && !hasWhole && !hasPartial) return false;
    if (filter.text) {
      const varNames = (b.variants ?? []).map((v) => v.variantName).join(' ');
      const hay = `${b.skuCode} ${b.name} ${b.categoryName} ${b.supplierName} ${b.color?.primaryName ?? ''} ${varNames} ${b.materialType === 'wood' ? 'خشب بلوط' : 'رخام كوارتز'}`;
      if (!fuzzyMatchArabic(filter.text, hay)) return false;
    }
    return true;
  });

  if (matched.length === 0) {
    return {
      kind: 'empty',
      headlineAr: 'لا توجد نتائج مطابقة لهذا السؤال',
      detailAr: 'جرّب أحد الأسئلة الجاهزة أعلاه أو ابحث باسم لون (أبيض، أسود، كالاكاتا) أو مقاس (أكبر من 2 متر).',
      matchedBoards: [],
      filter,
    };
  }

  const totalWhole = matched.reduce((s, b) => s + b.wholeQty, 0);
  const totalPart = matched.reduce((s, b) => s + b.partialCount, 0);
  const totalVal = matched.reduce((s, b) => s + b.inventoryValue, 0);
  return {
    kind: 'boards',
    headlineAr: `تم العثور على ${matched.length} صنف (${totalWhole} لوح كامل و ${totalPart} باقي مقصوص)`,
    detailAr: `إجمالي القيمة المطابقة: ${formatCompactCurrency(totalVal)}. اضغط على أي لوح لفتحه في استوديو القص المرئي.`,
    highlights: [
      { label: 'الأصناف', value: String(matched.length) },
      { label: 'ألواح كاملة', value: String(totalWhole) },
      { label: 'بواقي مقصوصة', value: String(totalPart) },
      { label: 'القيمة', value: formatCompactCurrency(totalVal) },
    ],
    matchedBoards: matched.slice(0, 4),
    filter,
  };
}
