import { useCallback, useEffect, useState } from 'react';
import type { MaterialType, StockStatus } from '../../shared/types/inventory';
import type { ReportFilter, ReportPayload, ReportType } from '../../shared/types/reports';

export function useReports(reloadKey: number) {
  const [reportType, setReportType] = useState<ReportType>('inventory_catalog');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [materialType, setMaterialType] = useState<MaterialType | 'all'>('all');
  const [categoryId, setCategoryId] = useState<number | 'all'>('all');
  const [status, setStatus] = useState<StockStatus | 'all'>('all');
  const [supplierId, setSupplierId] = useState<number | 'all'>('all');
  const [clientId, setClientId] = useState<number | 'all'>('all');
  const [searchText, setSearchText] = useState('');
  const [preview, setPreview] = useState<ReportPayload | null>(null);
  const [exporting, setExporting] = useState(false);

  const filter: ReportFilter = {
    reportType,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    materialType,
    categoryId,
    status,
    supplierId,
    clientId,
    searchText: searchText || undefined,
  };

  const clearFilters = () => {
    setFromDate('');
    setToDate('');
    setMaterialType('all');
    setCategoryId('all');
    setStatus('all');
    setSupplierId('all');
    setClientId('all');
    setSearchText('');
  };

  const loadPreview = useCallback(async () => {
    const data = await window.sdnApi.reports.preview(filter);
    setPreview(data);
  }, [reportType, fromDate, toDate, materialType, categoryId, status, supplierId, clientId, searchText]);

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
    clearFilters, preview, exporting, exportExcel, exportPdf,
  };
}
