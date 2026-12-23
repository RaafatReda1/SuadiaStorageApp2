import { useCallback, useEffect, useState } from 'react';
import type { MaterialType, StockStatus } from '../../shared/types/inventory';
import type {
  PartnerPresetFilter,
  PartnerSortBy,
  ReportFilter,
  ReportPayload,
  ReportType,
} from '../../shared/types/reports';

const DATE_REPORTS = new Set<ReportType>([
  'stock_in', 'stock_out', 'clients_summary', 'suppliers_summary',
]);

export function useReports(reloadKey: number) {
  const [reportType, setRawReportType] = useState<ReportType>('inventory_catalog');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [materialType, setMaterialType] = useState<MaterialType | 'all'>('all');
  const [categoryId, setCategoryId] = useState<number | 'all'>('all');
  const [status, setStatus] = useState<StockStatus | 'all'>('all');
  const [supplierId, setSupplierId] = useState<number | 'all'>('all');
  const [clientId, setClientId] = useState<number | 'all'>('all');
  const [searchText, setSearchText] = useState('');
  const [partnerPreset, setPartnerPreset] = useState<PartnerPresetFilter>('all');
  const [clientType, setClientType] = useState<'all' | 'client' | 'project' | 'workshop'>('all');
  const [minInvoice, setMinInvoice] = useState('');
  const [sortBy, setSortBy] = useState<PartnerSortBy>('total');
  const [outMode, setOutMode] = useState<'all' | 'whole' | 'cut' | 'workshop'>('all');
  const [minRemnantLength, setMinRemnantLength] = useState('');
  const [preview, setPreview] = useState<ReportPayload | null>(null);
  const [exporting, setExporting] = useState(false);

  const resetEntityFilters = useCallback((keepDates: boolean) => {
    if (!keepDates) { setFromDate(''); setToDate(''); }
    setMaterialType('all'); setCategoryId('all'); setStatus('all');
    setSupplierId('all'); setClientId('all'); setSearchText('');
    setPartnerPreset('all'); setClientType('all'); setMinInvoice('');
    setSortBy('total'); setOutMode('all'); setMinRemnantLength('');
  }, []);

  const setReportType = useCallback((next: ReportType) => {
    setRawReportType(next);
    resetEntityFilters(DATE_REPORTS.has(next));
  }, [resetEntityFilters]);

  const clearFilters = useCallback(() => resetEntityFilters(false), [resetEntityFilters]);

  const minInvNum = Number(minInvoice);
  const minLenNum = Number(minRemnantLength);
  const filter: ReportFilter = {
    reportType,
    fromDate: DATE_REPORTS.has(reportType) ? fromDate || undefined : undefined,
    toDate: DATE_REPORTS.has(reportType) ? toDate || undefined : undefined,
    materialType, categoryId, status, supplierId, clientId,
    searchText: searchText || undefined,
    partnerPreset: reportType === 'clients_summary' || reportType === 'suppliers_summary' ? partnerPreset : undefined,
    clientType: reportType === 'clients_summary' ? clientType : undefined,
    minInvoiceValue: (reportType === 'clients_summary' || reportType === 'suppliers_summary') && minInvNum > 0 ? minInvNum : undefined,
    sortBy: reportType === 'clients_summary' || reportType === 'suppliers_summary' ? sortBy : undefined,
    outMode: reportType === 'stock_out' ? outMode : undefined,
    minRemnantLengthCm: reportType === 'partial_remnants' && minLenNum > 0 ? minLenNum : undefined,
  };

  const activeFilterCount = [
    DATE_REPORTS.has(reportType) && Boolean(fromDate),
    DATE_REPORTS.has(reportType) && Boolean(toDate),
    materialType !== 'all', categoryId !== 'all', status !== 'all',
    supplierId !== 'all', clientId !== 'all', Boolean(searchText.trim()),
    partnerPreset !== 'all', clientType !== 'all', Boolean(minInvNum > 0),
    outMode !== 'all', Boolean(minLenNum > 0),
    (reportType === 'clients_summary' || reportType === 'suppliers_summary') && sortBy !== 'total',
  ].filter(Boolean).length;

  const loadPreview = useCallback(async () => {
    const data = await window.sdnApi.reports.preview(filter);
    setPreview(data);
  }, [reportType, fromDate, toDate, materialType, categoryId, status, supplierId, clientId, searchText, partnerPreset, clientType, minInvoice, sortBy, outMode, minRemnantLength]);

  useEffect(() => { void loadPreview(); }, [loadPreview, reloadKey]);

  const exportExcel = async () => {
    setExporting(true);
    try { return await window.sdnApi.reports.exportExcel(filter); }
    finally { setExporting(false); }
  };
  const exportPdf = async () => {
    setExporting(true);
    try { return await window.sdnApi.reports.exportPdf(filter); }
    finally { setExporting(false); }
  };

  return {
    reportType, setReportType, fromDate, setFromDate, toDate, setToDate,
    materialType, setMaterialType, categoryId, setCategoryId, status, setStatus,
    supplierId, setSupplierId, clientId, setClientId, searchText, setSearchText,
    partnerPreset, setPartnerPreset, clientType, setClientType, minInvoice, setMinInvoice,
    sortBy, setSortBy, outMode, setOutMode, minRemnantLength, setMinRemnantLength,
    activeFilterCount, clearFilters, preview, exporting, exportExcel, exportPdf,
  };
}
