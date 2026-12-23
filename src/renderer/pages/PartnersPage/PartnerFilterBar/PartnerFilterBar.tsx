import { RotateCcw, Search } from 'lucide-react';
import type { PartnerPresetFilter, PartnerSortBy } from '../../../../shared/types/reports';
import { Button } from '../../../components/common/Button/Button';
import { CLIENT_PRESETS, CLIENT_SORTS, SUPPLIER_PRESETS, SUPPLIER_SORTS } from '../../../utils/partnerFilterUtils';
import styles from './PartnerFilterBar.module.css';

interface PartnerFilterBarProps {
  kind: 'client' | 'supplier'; query: string; onQuery: (v: string) => void;
  preset: PartnerPresetFilter; onPreset: (p: PartnerPresetFilter) => void;
  clientType: 'all' | 'client' | 'project' | 'workshop'; onClientType: (v: 'all' | 'client' | 'project' | 'workshop') => void;
  minInvoice: string; onMinInvoice: (v: string) => void;
  fromDate: string; onFromDate: (v: string) => void; toDate: string; onToDate: (v: string) => void;
  sortBy: PartnerSortBy; onSortBy: (s: PartnerSortBy) => void; onClear: () => void;
}

export function PartnerFilterBar(p: PartnerFilterBarProps) {
  const presets = p.kind === 'client' ? CLIENT_PRESETS : SUPPLIER_PRESETS;
  const sorts = p.kind === 'client' ? CLIENT_SORTS : SUPPLIER_SORTS;
  return (
    <div className={styles.wrap}>
      <div className={styles.pills}>
        {presets.map((pr) => (
          <button key={pr.id} type="button" className={`${styles.pill} ${p.preset === pr.id ? styles.active : ''}`} onClick={() => p.onPreset(pr.id)}>{pr.label}</button>
        ))}
      </div>
      <div className={`${styles.row} ${p.kind === 'client' ? styles.rowCli : styles.rowSup}`}>
        <div className={styles.searchBox}><Search size={14} className={styles.sIc} /><input className={styles.in} value={p.query} onChange={(e) => p.onQuery(e.target.value)} placeholder={p.kind === 'client' ? 'ابحث باسم العميل أو الصنف المفضل...' : 'ابحث باسم المورد أو الصنف المورد...'} /></div>
        {p.kind === 'client' && (
          <select className={styles.ctrl} value={p.clientType} onChange={(e) => p.onClientType(e.target.value as 'all' | 'client' | 'project' | 'workshop')}>
            <option value="all">كل الأنواع</option><option value="client">عميل</option><option value="project">مشروع</option><option value="workshop">ورشة</option>
          </select>
        )}
        <input className={styles.ctrl} type="number" min={0} value={p.minInvoice} onChange={(e) => p.onMinInvoice(e.target.value)} placeholder={p.kind === 'client' ? 'أكبر فاتورة من (ر.س)' : 'أكبر شحنة من (ر.س)'} />
        <input className={styles.ctrl} type="date" value={p.fromDate} onChange={(e) => p.onFromDate(e.target.value)} title="من تاريخ" />
        <input className={styles.ctrl} type="date" value={p.toDate} onChange={(e) => p.onToDate(e.target.value)} title="إلى تاريخ" />
        <select className={styles.ctrl} value={p.sortBy} onChange={(e) => p.onSortBy(e.target.value as PartnerSortBy)}>
          {sorts.map((s) => <option key={s.id} value={s.id}>ترتيب: {s.label}</option>)}
        </select>
        <Button variant="ghost" size="sm" onClick={p.onClear}><RotateCcw size={14} /><span>مسح</span></Button>
      </div>
    </div>
  );
}
