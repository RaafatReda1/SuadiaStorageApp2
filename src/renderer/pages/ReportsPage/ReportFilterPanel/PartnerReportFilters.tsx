import type { PartnerPresetFilter, PartnerSortBy } from '../../../../shared/types/reports';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import { CLIENT_PRESETS, CLIENT_SORTS, SUPPLIER_PRESETS, SUPPLIER_SORTS } from '../../../utils/partnerFilterUtils';
import styles from './ReportFilterPanel.module.css';

interface PartnerReportFiltersProps {
  kind: 'client' | 'supplier';
  preset: PartnerPresetFilter; setPreset: (v: PartnerPresetFilter) => void;
  clientType: 'all' | 'client' | 'project' | 'workshop'; setClientType: (v: 'all' | 'client' | 'project' | 'workshop') => void;
  minInvoice: string; setMinInvoice: (v: string) => void;
  sortBy: PartnerSortBy; setSortBy: (v: PartnerSortBy) => void;
  fromDate: string; setFromDate: (v: string) => void; toDate: string; setToDate: (v: string) => void;
}

export function PartnerReportFilters(p: PartnerReportFiltersProps) {
  const isCli = p.kind === 'client';
  const presets = isCli ? CLIENT_PRESETS : SUPPLIER_PRESETS;
  const sorts = isCli ? CLIENT_SORTS : SUPPLIER_SORTS;
  return (
    <>
      <div className={styles.presets}>
        <span className={styles.pLbl}>{isCli ? 'شريحة العملاء:' : 'شريحة الموردين:'}</span>
        {presets.map((pr) => (
          <button key={pr.id} type="button" className={`${styles.chip} ${p.preset === pr.id ? styles.chipActive : ''}`} onClick={() => p.setPreset(pr.id)}>{pr.label}</button>
        ))}
      </div>
      <div className={styles.fields}>
        {isCli && (
          <Select label="نوع العميل" value={p.clientType} onChange={(e) => p.setClientType(e.target.value as 'all' | 'client' | 'project' | 'workshop')}>
            <option value="all">كل الأنواع</option><option value="client">عميل</option><option value="project">مشروع</option><option value="workshop">ورشة</option>
          </Select>
        )}
        <Input label={isCli ? 'أكبر فاتورة من (ر.س)' : 'أكبر شحنة من (ر.س)'} type="number" min={0} value={p.minInvoice} onChange={(e) => p.setMinInvoice(e.target.value)} placeholder="مثال: 3000" />
        <Select label="ترتيب حسب" value={p.sortBy} onChange={(e) => p.setSortBy(e.target.value as PartnerSortBy)}>
          {sorts.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </Select>
        <Input label="من تاريخ" type="date" value={p.fromDate} onChange={(e) => p.setFromDate(e.target.value)} />
        <Input label="إلى تاريخ" type="date" value={p.toDate} onChange={(e) => p.setToDate(e.target.value)} />
      </div>
    </>
  );
}
