import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ClientAnalyticsRow,
  PartnerPresetFilter,
  PartnerSortBy,
  ReportFilter,
  SupplierAnalyticsRow,
} from '../../shared/types/reports';
import { filterAndSortClients, filterAndSortSuppliers } from '../utils/partnerFilterUtils';

export function usePartnerAnalytics(kind: 'client' | 'supplier', reloadKey: number) {
  const [clients, setClients] = useState<ClientAnalyticsRow[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierAnalyticsRow[]>([]);
  const [query, setQuery] = useState('');
  const [preset, setPreset] = useState<PartnerPresetFilter>('all');
  const [clientType, setClientType] = useState<'all' | 'client' | 'project' | 'workshop'>('all');
  const [minInvoice, setMinInvoice] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortBy, setSortBy] = useState<PartnerSortBy>('total');
  const [busyExport, setBusyExport] = useState(false);

  const load = useCallback(async () => {
    const f = { fromDate: fromDate || undefined, toDate: toDate || undefined };
    if (kind === 'client') {
      const fn = window.sdnApi.partners?.getClientAnalytics;
      setClients(fn ? await fn(f).catch(() => []) : []);
    } else {
      const fn = window.sdnApi.partners?.getSupplierAnalytics;
      setSuppliers(fn ? await fn(f).catch(() => []) : []);
    }
  }, [kind, fromDate, toDate]);

  useEffect(() => { void load(); }, [load, reloadKey]);

  const minVal = Number(minInvoice) || 0;
  const filteredClients = useMemo(
    () => filterAndSortClients(clients, { query, preset, clientType, minInvoice: minVal, sortBy }),
    [clients, query, preset, clientType, minVal, sortBy],
  );
  const filteredSuppliers = useMemo(
    () => filterAndSortSuppliers(suppliers, { query, preset, minInvoice: minVal, sortBy }),
    [suppliers, query, preset, minVal, sortBy],
  );

  const clearFilters = () => {
    setQuery(''); setPreset('all'); setClientType('all'); setMinInvoice('');
    setFromDate(''); setToDate(''); setSortBy('total');
  };

  const buildSummaryFilter = (): ReportFilter => ({
    reportType: kind === 'client' ? 'clients_summary' : 'suppliers_summary',
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    searchText: query || undefined,
    partnerPreset: preset,
    clientType: kind === 'client' ? clientType : undefined,
    minInvoiceValue: minVal > 0 ? minVal : undefined,
    sortBy,
  });

  const exportSummary = async (fmt: 'excel' | 'pdf') => {
    setBusyExport(true);
    try {
      const f = buildSummaryFilter();
      return fmt === 'excel' ? await window.sdnApi.reports.exportExcel(f) : await window.sdnApi.reports.exportPdf(f);
    } finally { setBusyExport(false); }
  };

  const exportSingleStatement = async (partnerId: number, fmt: 'excel' | 'pdf') => {
    setBusyExport(true);
    try {
      const f: ReportFilter = {
        reportType: kind === 'client' ? 'stock_out' : 'stock_in',
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        clientId: kind === 'client' ? partnerId : undefined,
        supplierId: kind === 'supplier' ? partnerId : undefined,
      };
      return fmt === 'excel' ? await window.sdnApi.reports.exportExcel(f) : await window.sdnApi.reports.exportPdf(f);
    } finally { setBusyExport(false); }
  };

  return {
    clients, suppliers, filteredClients, filteredSuppliers,
    query, setQuery, preset, setPreset, clientType, setClientType,
    minInvoice, setMinInvoice, fromDate, setFromDate, toDate, setToDate,
    sortBy, setSortBy, clearFilters, busyExport, exportSummary, exportSingleStatement, reload: load,
  };
}
