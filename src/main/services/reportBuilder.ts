import ExcelJS from 'exceljs';
import { listBoards, listStockIn, listStockOut } from './inventoryService';
import { getDashboardSummary } from './dashboardService';
import {
  applyClientFilters,
  applySupplierFilters,
  getClientAnalytics,
  getSupplierAnalytics,
} from './partnerAnalyticsService';
import type {
  ReportFilter,
  ReportKpi,
  ReportPayload,
  ReportRowMeta,
} from '../../shared/types/reports';

function normAr(s: string): string {
  return s
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

function fmtCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(2).replace(/\.?0+$/, '')}K`;
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
}

function fmtSarCompact(n: number): string {
  return `${fmtCompact(n)} ر.س`;
}

export function buildReportData(filter: ReportFilter): ReportPayload {
  const from = filter.fromDate || '';
  const to = filter.toDate || '';
  const q = normAr(filter.searchText ?? '');
  const inDateRange = (d: string) => (!from || d >= from) && (!to || d <= to);
  const matchesQ = (parts: (string | number | null | undefined)[]) =>
    !q || q.split(/\s+/).every((tok) => normAr(parts.filter(Boolean).join(' ')).includes(tok));

  if (filter.reportType === 'inventory_catalog' || filter.reportType === 'low_stock') {
    let items = listBoards();
    if (filter.materialType && filter.materialType !== 'all') {
      items = items.filter((b) => b.materialType === filter.materialType);
    }
    if (filter.categoryId && filter.categoryId !== 'all') {
      items = items.filter((b) => b.categoryId === filter.categoryId);
    }
    if (filter.supplierId && filter.supplierId !== 'all') {
      items = items.filter((b) => b.primarySupplierId === filter.supplierId);
    }
    if (filter.status && filter.status !== 'all') {
      items = items.filter((b) => b.status === filter.status);
    }
    if (filter.reportType === 'low_stock') {
      items = items.filter((b) => b.status !== 'متوفر');
    }
    if (q) {
      items = items.filter((b) =>
        matchesQ([
          b.skuCode, b.name, b.categoryName, b.supplierName, b.color?.primaryName,
          ...b.variants.map((v) => v.variantName),
          ...b.partialPieces.map((p) => p.pieceCode),
        ]),
      );
    }

    const totalWhole = items.reduce((s, b) => s + b.wholeQty, 0);
    const totalPart = items.reduce((s, b) => s + b.partialCount, 0);
    const totalVal = Number(items.reduce((s, b) => s + b.inventoryValue, 0).toFixed(2));
    const lowCount = items.filter((b) => b.status !== 'متوفر').length;
    const totalSqm = Number(items.reduce((s, b) => s + b.totalAvailableSqm, 0).toFixed(2));

    const kpis: ReportKpi[] = [
      { labelAr: 'قيمة المخزون', valueAr: fmtSarCompact(totalVal), tone: 'lime' },
      { labelAr: 'الألواح الكاملة', valueAr: fmtCompact(totalWhole), tone: 'ok' },
      { labelAr: 'البواقي المقصوصة', valueAr: fmtCompact(totalPart), tone: 'neutral' },
      { labelAr: 'منخفض / نفذ', valueAr: String(lowCount), tone: lowCount > 0 ? 'warn' : 'ok' },
    ];

    const rowMeta: ReportRowMeta[] = items.map((b) => ({
      tone: b.status === 'نفذ' ? 'err' : b.status === 'منخفض - اطلب' ? 'warn' : 'ok',
    }));

    const rows = items.map((b) => ({
      skuCode: b.skuCode,
      name: b.name,
      categoryName: b.categoryName,
      dimensions: `${b.lengthCm}×${b.widthCm}×${b.thicknessCm} سم`,
      supplierName: b.supplierName,
      wholeQty: b.wholeQty,
      partialCount: b.partialCount,
      totalSqm: b.totalAvailableSqm,
      defaultCost: b.defaultCost,
      defaultSellingPrice: b.defaultSellingPrice,
      inventoryValue: b.inventoryValue,
      status: b.status,
    }));

    return {
      titleAr:
        filter.reportType === 'low_stock'
          ? 'تقرير الأصناف المنخفضة والمنتهية'
          : 'تقرير دليل الأصناف والمخزون الحالي',
      subtitleAr: `تاريخ التقرير: ${new Date().toISOString().slice(0, 10)} — عدد الأصناف: ${rows.length}`,
      kpis,
      columns: [
        { key: 'skuCode', labelAr: 'الكود', type: 'text' },
        { key: 'name', labelAr: 'اسم الصنف / اللون', type: 'text' },
        { key: 'categoryName', labelAr: 'الفئة', type: 'text' },
        { key: 'dimensions', labelAr: 'المقاس', type: 'text' },
        { key: 'supplierName', labelAr: 'المورد', type: 'text' },
        { key: 'wholeQty', labelAr: 'كامل', type: 'number' },
        { key: 'partialCount', labelAr: 'بواقي', type: 'number' },
        { key: 'totalSqm', labelAr: 'م²', type: 'number' },
        { key: 'defaultCost', labelAr: 'التكلفة', type: 'currency' },
        { key: 'defaultSellingPrice', labelAr: 'البيع', type: 'currency' },
        { key: 'inventoryValue', labelAr: 'القيمة', type: 'currency' },
        { key: 'status', labelAr: 'الحالة', type: 'status' },
      ],
      rows,
      rowMeta,
      totals: {
        skuCode: 'الإجمالي',
        wholeQty: totalWhole,
        partialCount: totalPart,
        totalSqm,
        inventoryValue: totalVal,
      },
    };
  }

  if (filter.reportType === 'stock_in') {
    const boardMap = new Map(listBoards().map((b) => [b.id, b]));
    const filtered = listStockIn().filter((r) => {
      if (!inDateRange(r.movementDate)) return false;
      if (filter.supplierId && filter.supplierId !== 'all' && r.supplierId !== filter.supplierId) return false;
      const b = boardMap.get(r.boardId);
      if (filter.materialType && filter.materialType !== 'all' && b?.materialType !== filter.materialType) return false;
      if (filter.categoryId && filter.categoryId !== 'all' && b?.categoryId !== filter.categoryId) return false;
      return matchesQ([r.movementCode, r.boardSku, r.boardName, r.variantName, r.supplierName, r.invoiceNumber, r.batchNumber, r.notes, r.createdByName]);
    });
    const totalQty = filtered.reduce((s, r) => s + r.qty, 0);
    const totalVal = Number(filtered.reduce((s, r) => s + r.totalCost, 0).toFixed(2));
    const rows = filtered.map((r) => ({
      movementCode: r.movementCode,
      movementDate: r.movementDate,
      invoiceNumber: r.invoiceNumber ?? '-',
      supplierName: r.supplierName,
      boardSku: r.boardSku,
      boardName: r.variantName ? `${r.boardName} (${r.variantName})` : r.boardName,
      qty: r.qty,
      cost: r.cost,
      pricePerMeter1d: r.pricePerMeter1d ?? '-',
      totalCost: r.totalCost,
      batchNumber: r.batchNumber ?? '-',
    }));
    return {
      titleAr: 'تقرير حركة الوارد',
      subtitleAr: `الفترة: ${from || 'البداية'} إلى ${to || 'اليوم'} — عدد الحركات: ${rows.length}`,
      kpis: [
        { labelAr: 'إجمالي المشتريات', valueAr: fmtSarCompact(totalVal), tone: 'lime' },
        { labelAr: 'إجمالي الألواح', valueAr: fmtCompact(totalQty), tone: 'ok' },
        { labelAr: 'عدد الشحنات', valueAr: String(rows.length), tone: 'neutral' },
        { labelAr: 'متوسط اللوح', valueAr: totalQty > 0 ? fmtSarCompact(totalVal / totalQty) : '-', tone: 'neutral' },
      ],
      columns: [
        { key: 'movementCode', labelAr: 'الحركة', type: 'text' },
        { key: 'movementDate', labelAr: 'التاريخ', type: 'text' },
        { key: 'invoiceNumber', labelAr: 'الفاتورة', type: 'text' },
        { key: 'supplierName', labelAr: 'المورد', type: 'text' },
        { key: 'boardSku', labelAr: 'الكود', type: 'text' },
        { key: 'boardName', labelAr: 'الصنف', type: 'text' },
        { key: 'qty', labelAr: 'الكمية', type: 'number' },
        { key: 'cost', labelAr: 'التكلفة', type: 'currency' },
        { key: 'totalCost', labelAr: 'الإجمالي', type: 'currency' },
        { key: 'batchNumber', labelAr: 'التشغيلة', type: 'text' },
      ],
      rows,
      rowMeta: rows.map(() => ({ tone: 'ok' as const })),
      totals: { movementCode: 'الإجمالي', qty: totalQty, totalCost: totalVal },
    };
  }

  if (filter.reportType === 'stock_out') {
    const boardMap = new Map(listBoards().map((b) => [b.id, b]));
    const filtered = listStockOut().filter((r) => {
      if (!inDateRange(r.movementDate)) return false;
      if (filter.clientId && filter.clientId !== 'all' && r.clientId !== filter.clientId) return false;
      if (filter.outMode === 'cut' && !r.isPartial) return false;
      if (filter.outMode === 'workshop' && r.outType !== 'workshop') return false;
      if (filter.outMode === 'whole' && (r.isPartial || r.outType === 'workshop')) return false;
      const b = boardMap.get(r.boardId);
      if (filter.materialType && filter.materialType !== 'all' && b?.materialType !== filter.materialType) return false;
      if (filter.categoryId && filter.categoryId !== 'all' && b?.categoryId !== filter.categoryId) return false;
      return matchesQ([r.movementCode, r.boardSku, r.boardName, r.variantName, r.clientName, r.invoiceOrWoNumber, r.notes, r.createdByName]);
    });
    const totalQty = Number(filtered.reduce((s, r) => s + r.qty, 0).toFixed(2));
    const totalVal = Number(filtered.reduce((s, r) => s + r.totalPrice, 0).toFixed(2));
    const cutCount = filtered.filter((r) => r.isPartial).length;
    const rows = filtered.map((r) => ({
      movementCode: r.movementCode,
      movementDate: r.movementDate,
      invoiceOrWoNumber: r.invoiceOrWoNumber ?? '-',
      clientName: r.clientName,
      boardSku: r.boardSku,
      boardName: r.variantName ? `${r.boardName} (${r.variantName})` : r.boardName,
      modeLabel: r.cutMode === 'meters'
        ? `صرف بالمتر (${r.metersQty ?? Number(((r.cutLengthCm ?? 0) / 100).toFixed(2))} م)`
        : r.isPartial
          ? r.cutMode === '2d' && r.cutWidthCm
            ? `قص مساحة (${r.cutLengthCm ?? 0}×${r.cutWidthCm} سم)`
            : `قص طولي (${r.cutLengthCm ?? 0} سم)`
          : r.outType === 'workshop'
            ? 'صرف للورشة'
            : 'بيع كامل',
      qty: r.qty,
      totalPrice: r.totalPrice,
    }));
    return {
      titleAr: 'تقرير حركة المنصرف والمبيعات',
      subtitleAr: `الفترة: ${from || 'البداية'} إلى ${to || 'اليوم'} — عدد الحركات: ${rows.length}`,
      kpis: [
        { labelAr: 'إجمالي المبيعات', valueAr: fmtSarCompact(totalVal), tone: 'lime' },
        { labelAr: 'إجمالي المنصرف', valueAr: fmtCompact(totalQty), tone: 'neutral' },
        { labelAr: 'عمليات قص جزئي', valueAr: String(cutCount), tone: cutCount > 0 ? 'warn' : 'neutral' },
        { labelAr: 'عدد الفواتير', valueAr: String(rows.length), tone: 'ok' },
      ],
      columns: [
        { key: 'movementCode', labelAr: 'الحركة', type: 'text' },
        { key: 'movementDate', labelAr: 'التاريخ', type: 'text' },
        { key: 'invoiceOrWoNumber', labelAr: 'الفاتورة / الأمر', type: 'text' },
        { key: 'clientName', labelAr: 'العميل / المشروع', type: 'text' },
        { key: 'boardSku', labelAr: 'الكود', type: 'text' },
        { key: 'boardName', labelAr: 'الصنف', type: 'text' },
        { key: 'modeLabel', labelAr: 'نوع الصرف', type: 'status' },
        { key: 'qty', labelAr: 'الكمية', type: 'number' },
        { key: 'totalPrice', labelAr: 'الإجمالي', type: 'currency' },
      ],
      rows,
      rowMeta: filtered.map((r) => ({ tone: r.isPartial ? 'info' : r.outType === 'workshop' ? 'warn' : 'ok' })),
      totals: { movementCode: 'الإجمالي', qty: totalQty, totalPrice: totalVal },
    };
  }

  if (filter.reportType === 'partial_remnants') {
    let boards = listBoards();
    if (filter.materialType && filter.materialType !== 'all') {
      boards = boards.filter((b) => b.materialType === filter.materialType);
    }
    if (filter.categoryId && filter.categoryId !== 'all') {
      boards = boards.filter((b) => b.categoryId === filter.categoryId);
    }
    const minLen = Number(filter.minRemnantLengthCm) || 0;
    const rows = boards
      .flatMap((b) =>
        b.partialPieces
          .filter((p) => minLen <= 0 || Math.max(p.remainingLengthCm, p.remainingWidthCm) >= minLen)
          .map((p) => ({
            pieceCode: p.pieceCode,
            boardSku: b.skuCode,
            boardName: b.name,
            categoryName: b.categoryName,
            originalDim: `${p.originalLengthCm}×${p.originalWidthCm} سم`,
            remainingDim: `${p.remainingLengthCm}×${p.remainingWidthCm} سم`,
            areaSqm: Number(((p.remainingLengthCm * p.remainingWidthCm) / 10000).toFixed(2)),
            notes: p.notes ?? '-',
          })),
      )
      .filter((r) => matchesQ([r.pieceCode, r.boardSku, r.boardName, r.categoryName, r.notes]));
    const totalSqm = Number(rows.reduce((s, r) => s + r.areaSqm, 0).toFixed(2));
    return {
      titleAr: 'تقرير البواقي والقطع الجزئية المتوفرة',
      subtitleAr: `إجمالي القطع الجزئية النشطة: ${rows.length}`,
      kpis: [
        { labelAr: 'عدد البواقي', valueAr: String(rows.length), tone: 'lime' },
        { labelAr: 'إجمالي المساحة', valueAr: `${fmtCompact(totalSqm)} م²`, tone: 'ok' },
        { labelAr: 'متوسط القطعة', valueAr: rows.length > 0 ? `${(totalSqm / rows.length).toFixed(2)} م²` : '-', tone: 'neutral' },
        { labelAr: 'الحالة', valueAr: 'قابلة لإعادة القص', tone: 'neutral' },
      ],
      columns: [
        { key: 'pieceCode', labelAr: 'كود الباقي', type: 'text' },
        { key: 'boardSku', labelAr: 'الكود', type: 'text' },
        { key: 'boardName', labelAr: 'الصنف', type: 'text' },
        { key: 'categoryName', labelAr: 'الفئة', type: 'text' },
        { key: 'originalDim', labelAr: 'الأصلي', type: 'text' },
        { key: 'remainingDim', labelAr: 'المتبقي', type: 'text' },
        { key: 'areaSqm', labelAr: 'م²', type: 'number' },
        { key: 'notes', labelAr: 'ملاحظات', type: 'text' },
      ],
      rows,
      rowMeta: rows.map(() => ({ tone: 'info' as const })),
      totals: { pieceCode: 'الإجمالي', areaSqm: totalSqm },
    };
  }

  if (filter.reportType === 'clients_summary') {
    const filtered = applyClientFilters(
      getClientAnalytics({ fromDate: from, toDate: to }),
      filter,
    );
    const totalSpent = Number(filtered.reduce((s, r) => s + r.totalSpent, 0).toFixed(2));
    const totalProfit = Number(filtered.reduce((s, r) => s + r.estimatedProfit, 0).toFixed(2));
    const totalInv = filtered.reduce((s, r) => s + r.invoiceCount, 0);
    const totalCuts = filtered.reduce((s, r) => s + r.cutOrdersCount, 0);
    const maxInv = Math.max(0, ...filtered.map((r) => r.maxInvoiceValue));
    const typeAr = { client: 'عميل', project: 'مشروع', workshop: 'ورشة' };
    const tierAr = { vip: 'VIP مميز', active: 'نشط', normal: 'عادي', inactive: 'بدون تعامل' };
    return {
      titleAr: 'تقرير تحليل العملاء والمشاريع',
      subtitleAr: `الفترة: ${from || 'البداية'} إلى ${to || 'اليوم'} — عدد العملاء: ${filtered.length}`,
      kpis: [
        { labelAr: 'إجمالي مبيعات العملاء', valueAr: fmtSarCompact(totalSpent), tone: 'lime' },
        { labelAr: 'الربح التقديري', valueAr: fmtSarCompact(totalProfit), tone: totalProfit >= 0 ? 'ok' : 'err' },
        { labelAr: 'أكبر فاتورة مسجلة', valueAr: fmtSarCompact(maxInv), tone: 'warn' },
        { labelAr: 'عدد الفواتير', valueAr: String(totalInv), tone: 'neutral' },
      ],
      columns: [
        { key: 'name', labelAr: 'العميل / المشروع', type: 'text' },
        { key: 'typeLabel', labelAr: 'النوع', type: 'text' },
        { key: 'tierLabel', labelAr: 'التصنيف', type: 'status' },
        { key: 'invoiceCount', labelAr: 'الفواتير', type: 'number' },
        { key: 'cutOrdersCount', labelAr: 'القص', type: 'number' },
        { key: 'totalSpent', labelAr: 'إجمالي المبيعات', type: 'currency' },
        { key: 'maxInvoiceValue', labelAr: 'أكبر فاتورة', type: 'currency' },
        { key: 'estimatedProfit', labelAr: 'الربح المقدر', type: 'currency' },
        { key: 'marginLabel', labelAr: 'الهامش', type: 'text' },
        { key: 'lastOrderDate', labelAr: 'آخر تعامل', type: 'text' },
      ],
      rows: filtered.map((r) => ({
        name: r.name,
        typeLabel: typeAr[r.clientType],
        tierLabel: tierAr[r.tier],
        invoiceCount: r.invoiceCount,
        cutOrdersCount: r.cutOrdersCount,
        totalSpent: r.totalSpent,
        maxInvoiceValue: r.maxInvoiceValue,
        estimatedProfit: r.estimatedProfit,
        marginLabel: `${r.profitMarginPct}%`,
        lastOrderDate: r.lastOrderDate ?? '-',
      })),
      rowMeta: filtered.map((r) => ({ tone: r.tier === 'vip' ? 'ok' : r.tier === 'inactive' ? 'warn' : undefined })),
      totals: {
        name: 'الإجمالي',
        invoiceCount: totalInv,
        cutOrdersCount: totalCuts,
        totalSpent,
        estimatedProfit: totalProfit,
      },
    };
  }

  if (filter.reportType === 'suppliers_summary') {
    const filtered = applySupplierFilters(
      getSupplierAnalytics({ fromDate: from, toDate: to }),
      filter,
    );
    const totalVal = Number(filtered.reduce((s, r) => s + r.totalSuppliedValue, 0).toFixed(2));
    const totalBoards = filtered.reduce((s, r) => s + r.totalBoardsSupplied, 0);
    const totalShips = filtered.reduce((s, r) => s + r.shipmentCount, 0);
    const maxShip = Math.max(0, ...filtered.map((r) => r.maxShipmentValue));
    const tierAr = { primary: 'مورد رئيسي', active: 'نشط', normal: 'عادي', inactive: 'بدون توريد' };
    return {
      titleAr: 'تقرير تحليل الموردين والتوريدات',
      subtitleAr: `الفترة: ${from || 'البداية'} إلى ${to || 'اليوم'} — عدد الموردين: ${filtered.length}`,
      kpis: [
        { labelAr: 'إجمالي التوريدات', valueAr: fmtSarCompact(totalVal), tone: 'lime' },
        { labelAr: 'الألواح الموردة', valueAr: fmtCompact(totalBoards), tone: 'ok' },
        { labelAr: 'أكبر شحنة', valueAr: fmtSarCompact(maxShip), tone: 'warn' },
        { labelAr: 'عدد الشحنات', valueAr: String(totalShips), tone: 'neutral' },
      ],
      columns: [
        { key: 'name', labelAr: 'المورد', type: 'text' },
        { key: 'tierLabel', labelAr: 'التصنيف', type: 'status' },
        { key: 'shipmentCount', labelAr: 'الشحنات', type: 'number' },
        { key: 'totalBoardsSupplied', labelAr: 'الألواح', type: 'number' },
        { key: 'linkedSkuCount', labelAr: 'الأصناف', type: 'number' },
        { key: 'totalSuppliedValue', labelAr: 'إجمالي التوريد', type: 'currency' },
        { key: 'maxShipmentValue', labelAr: 'أكبر شحنة', type: 'currency' },
        { key: 'avgUnitCost', labelAr: 'متوسط اللوح', type: 'currency' },
        { key: 'lastSupplyDate', labelAr: 'آخر توريد', type: 'text' },
      ],
      rows: filtered.map((r) => ({
        name: r.name,
        tierLabel: tierAr[r.tier],
        shipmentCount: r.shipmentCount,
        totalBoardsSupplied: r.totalBoardsSupplied,
        linkedSkuCount: r.linkedSkuCount,
        totalSuppliedValue: r.totalSuppliedValue,
        maxShipmentValue: r.maxShipmentValue,
        avgUnitCost: r.avgUnitCost,
        lastSupplyDate: r.lastSupplyDate ?? '-',
      })),
      rowMeta: filtered.map((r) => ({ tone: r.tier === 'primary' ? 'ok' : r.tier === 'inactive' ? 'warn' : undefined })),
      totals: {
        name: 'الإجمالي',
        shipmentCount: totalShips,
        totalBoardsSupplied: totalBoards,
        totalSuppliedValue: totalVal,
      },
    };
  }

  const hasCatScope = (filter.materialType && filter.materialType !== 'all') || (filter.categoryId && filter.categoryId !== 'all');
  const catBase = hasCatScope
    ? (() => {
        const grouped = new Map<string, { categoryName: string; skuCount: number; wholeBoards: number; partialPieces: number; inventoryValue: number }>();
        for (const b of listBoards()) {
          if (filter.materialType && filter.materialType !== 'all' && b.materialType !== filter.materialType) continue;
          if (filter.categoryId && filter.categoryId !== 'all' && b.categoryId !== filter.categoryId) continue;
          const prev = grouped.get(b.categoryName) ?? { categoryName: b.categoryName, skuCount: 0, wholeBoards: 0, partialPieces: 0, inventoryValue: 0 };
          prev.skuCount += 1;
          prev.wholeBoards += b.wholeQty;
          prev.partialPieces += b.partialCount;
          prev.inventoryValue = Number((prev.inventoryValue + b.inventoryValue).toFixed(2));
          grouped.set(b.categoryName, prev);
        }
        return Array.from(grouped.values());
      })()
    : getDashboardSummary().categorySummary;
  const rows = catBase
    .filter((c) => matchesQ([c.categoryName]))
    .map((c) => ({
      categoryName: c.categoryName,
      skuCount: c.skuCount,
      wholeBoards: c.wholeBoards,
      partialPieces: c.partialPieces,
      inventoryValue: c.inventoryValue,
    }));
  const totalVal = Number(rows.reduce((s, r) => s + r.inventoryValue, 0).toFixed(2));
  const totalWhole = rows.reduce((s, r) => s + r.wholeBoards, 0);
  const totalSkus = rows.reduce((s, r) => s + r.skuCount, 0);
  const totalPart = rows.reduce((s, r) => s + r.partialPieces, 0);
  return {
    titleAr: 'تقرير ملخص المخزون حسب الفئة',
    subtitleAr: `تاريخ التقرير: ${new Date().toISOString().slice(0, 10)}`,
    kpis: [
      { labelAr: 'إجمالي القيمة', valueAr: fmtSarCompact(totalVal), tone: 'lime' },
      { labelAr: 'عدد الفئات', valueAr: String(rows.length), tone: 'neutral' },
      { labelAr: 'الألواح الكاملة', valueAr: fmtCompact(totalWhole), tone: 'ok' },
      { labelAr: 'الأصناف المسجلة', valueAr: String(totalSkus), tone: 'neutral' },
    ],
    columns: [
      { key: 'categoryName', labelAr: 'الفئة', type: 'text' },
      { key: 'skuCount', labelAr: 'الأصناف', type: 'number' },
      { key: 'wholeBoards', labelAr: 'ألواح كاملة', type: 'number' },
      { key: 'partialPieces', labelAr: 'بواقي', type: 'number' },
      { key: 'inventoryValue', labelAr: 'قيمة المخزون', type: 'currency' },
    ],
    rows,
    totals: {
      categoryName: 'الإجمالي',
      skuCount: totalSkus,
      wholeBoards: totalWhole,
      partialPieces: totalPart,
      inventoryValue: totalVal,
    },
  };
}

export async function generateExcelBuffer(report: ReportPayload): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet(report.titleAr.slice(0, 31), {
    views: [{ rightToLeft: true }],
  });

  const colCount = report.columns.length;
  sheet.mergeCells(1, 1, 1, colCount);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = `سدن Sdn | ${report.titleAr}`;
  titleCell.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF111312' } };
  titleCell.alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getRow(1).height = 30;

  sheet.mergeCells(2, 1, 2, colCount);
  const subCell = sheet.getCell(2, 1);
  const kpiLine = report.kpis.map((k) => `${k.labelAr}: ${k.valueAr}`).join('  |  ');
  subCell.value = `${report.subtitleAr}   —   ${kpiLine}`;
  subCell.font = { size: 10, bold: true, color: { argb: 'FF3A4900' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF4CC' } };
  subCell.alignment = { horizontal: 'right', vertical: 'middle' };
  sheet.getRow(2).height = 24;

  const headerRow = sheet.addRow(report.columns.map((c) => c.labelAr));
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF222825' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  report.rows.forEach((r, idx) => {
    const vals = report.columns.map((c) => r[c.key] ?? '');
    const row = sheet.addRow(vals);
    const metaTone = report.rowMeta?.[idx]?.tone;
    row.eachCell((cell, colNumber) => {
      const colMeta = report.columns[colNumber - 1];
      if (colMeta?.type === 'currency') cell.numFmt = '#,##0.00 "ر.س"';
      else if (colMeta?.type === 'number') cell.numFmt = '#,##0.##';
      cell.alignment = { horizontal: 'center', vertical: 'middle' };

      if (colMeta?.type === 'status') {
        const s = String(cell.value ?? '');
        if (s.includes('نفذ')) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDEAEA' } };
          cell.font = { bold: true, color: { argb: 'FFA52424' } };
        } else if (s.includes('منخفض')) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3DB' } };
          cell.font = { bold: true, color: { argb: 'FF945700' } };
        } else if (s.includes('قص')) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F0FB' } };
          cell.font = { bold: true, color: { argb: 'FF1E5292' } };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F5E9' } };
          cell.font = { bold: true, color: { argb: 'FF1B6B2F' } };
        }
      } else if (metaTone === 'err') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF5F5' } };
      } else if (metaTone === 'warn') {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFAF0' } };
      } else if (idx % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F8F6' } };
      }
    });
  });

  if (report.totals) {
    const totalVals = report.columns.map((c) => report.totals?.[c.key] ?? '');
    const tRow = sheet.addRow(totalVals);
    tRow.height = 24;
    tRow.eachCell((cell, colNumber) => {
      const colMeta = report.columns[colNumber - 1];
      cell.font = { bold: true, color: { argb: 'FF111312' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDF4CC' } };
      if (colMeta?.type === 'currency') cell.numFmt = '#,##0.00 "ر.س"';
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });
  }

  sheet.columns.forEach((col, i) => {
    const key = report.columns[i]?.key ?? '';
    col.width = key === 'name' || key === 'boardName' || key === 'supplierName' || key === 'clientName' ? 26 : 16;
  });

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
