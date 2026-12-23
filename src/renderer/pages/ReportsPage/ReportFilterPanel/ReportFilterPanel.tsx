import { Filter, RotateCcw } from 'lucide-react';
import type { BoardWithStock, Category, Client, MaterialType, StockStatus, Supplier } from '../../../../shared/types/inventory';
import type { PartnerPresetFilter, PartnerSortBy, ReportType } from '../../../../shared/types/reports';
import { Button } from '../../../components/common/Button/Button';
import { ReportSearchSuggest } from '../ReportSearchSuggest/ReportSearchSuggest';
import { DatePresetBar } from './DatePresetBar';
import { InventoryReportFilters } from './InventoryReportFilters';
import { MovementReportFilters } from './MovementReportFilters';
import { PartnerReportFilters } from './PartnerReportFilters';
import styles from './ReportFilterPanel.module.css';

interface ReportFilterPanelProps {
  boards: BoardWithStock[]; suppliers: Supplier[]; clients: Client[]; categories: Category[];
  reportType: ReportType; previewRows?: Record<string, string | number | null>[];
  fromDate: string; setFromDate: (v: string) => void; toDate: string; setToDate: (v: string) => void;
  materialType: MaterialType | 'all'; setMaterialType: (v: MaterialType | 'all') => void;
  categoryId: number | 'all'; setCategoryId: (v: number | 'all') => void;
  status: StockStatus | 'all'; setStatus: (v: StockStatus | 'all') => void;
  supplierId: number | 'all'; setSupplierId: (v: number | 'all') => void;
  clientId: number | 'all'; setClientId: (v: number | 'all') => void;
  partnerPreset: PartnerPresetFilter; setPartnerPreset: (v: PartnerPresetFilter) => void;
  clientType: 'all' | 'client' | 'project' | 'workshop'; setClientType: (v: 'all' | 'client' | 'project' | 'workshop') => void;
  minInvoice: string; setMinInvoice: (v: string) => void;
  sortBy: PartnerSortBy; setSortBy: (v: PartnerSortBy) => void;
  outMode: 'all' | 'whole' | 'cut' | 'workshop'; setOutMode: (v: 'all' | 'whole' | 'cut' | 'workshop') => void;
  minRemnantLength: string; setMinRemnantLength: (v: string) => void;
  searchText: string; setSearchText: (v: string) => void; activeFilterCount: number; onClear: () => void;
}

const ENTITY_LABEL: Record<ReportType, string> = {
  inventory_catalog: 'دليل المخزون', stock_in: 'حركة الوارد', stock_out: 'حركة المنصرف',
  partial_remnants: 'البواقي المقصوصة', low_stock: 'منخفض / نفذ', category_summary: 'ملخص الفئات',
  clients_summary: 'تقرير العملاء', suppliers_summary: 'تقرير الموردين',
};

export function ReportFilterPanel(p: ReportFilterPanelProps) {
  const isPartner = p.reportType === 'clients_summary' || p.reportType === 'suppliers_summary';
  const isMove = p.reportType === 'stock_in' || p.reportType === 'stock_out';
  return (
    <div className={styles.wrap}>
      <div className={styles.topRow}>
        <div className={styles.entityTag}><Filter size={13} /><span>فلاتر {ENTITY_LABEL[p.reportType]}</span>{p.activeFilterCount > 0 && <b className={styles.count}>{p.activeFilterCount}</b>}</div>
        {(isPartner || isMove) && <DatePresetBar fromDate={p.fromDate} toDate={p.toDate} onChange={(f, t) => { p.setFromDate(f); p.setToDate(t); }} />}
        <Button variant="danger" size="sm" className={styles.clear} onClick={p.onClear}><RotateCcw size={14} /><span>مسح</span></Button>
      </div>
      <ReportSearchSuggest value={p.searchText} onChange={p.setSearchText} reportType={p.reportType} boards={p.boards} suppliers={p.suppliers} clients={p.clients} categories={p.categories} previewRows={p.previewRows} />
      {isPartner && <PartnerReportFilters kind={p.reportType === 'clients_summary' ? 'client' : 'supplier'} preset={p.partnerPreset} setPreset={p.setPartnerPreset} clientType={p.clientType} setClientType={p.setClientType} minInvoice={p.minInvoice} setMinInvoice={p.setMinInvoice} sortBy={p.sortBy} setSortBy={p.setSortBy} fromDate={p.fromDate} setFromDate={p.setFromDate} toDate={p.toDate} setToDate={p.setToDate} />}
      {isMove && <MovementReportFilters kind={p.reportType as 'stock_in' | 'stock_out'} suppliers={p.suppliers} clients={p.clients} categories={p.categories} supplierId={p.supplierId} setSupplierId={p.setSupplierId} clientId={p.clientId} setClientId={p.setClientId} materialType={p.materialType} setMaterialType={p.setMaterialType} categoryId={p.categoryId} setCategoryId={p.setCategoryId} outMode={p.outMode} setOutMode={p.setOutMode} fromDate={p.fromDate} setFromDate={p.setFromDate} toDate={p.toDate} setToDate={p.setToDate} />}
      {!isPartner && !isMove && <InventoryReportFilters reportType={p.reportType} suppliers={p.suppliers} categories={p.categories} materialType={p.materialType} setMaterialType={p.setMaterialType} categoryId={p.categoryId} setCategoryId={p.setCategoryId} supplierId={p.supplierId} setSupplierId={p.setSupplierId} status={p.status} setStatus={p.setStatus} minRemnantLength={p.minRemnantLength} setMinRemnantLength={p.setMinRemnantLength} />}
    </div>
  );
}
