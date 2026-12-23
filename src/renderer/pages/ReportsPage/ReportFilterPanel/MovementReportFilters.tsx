import type { Category, Client, MaterialType, Supplier } from '../../../../shared/types/inventory';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import styles from './ReportFilterPanel.module.css';

interface MovementReportFiltersProps {
  kind: 'stock_in' | 'stock_out';
  suppliers: Supplier[]; clients: Client[]; categories: Category[];
  supplierId: number | 'all'; setSupplierId: (v: number | 'all') => void;
  clientId: number | 'all'; setClientId: (v: number | 'all') => void;
  materialType: MaterialType | 'all'; setMaterialType: (v: MaterialType | 'all') => void;
  categoryId: number | 'all'; setCategoryId: (v: number | 'all') => void;
  outMode: 'all' | 'whole' | 'cut' | 'workshop'; setOutMode: (v: 'all' | 'whole' | 'cut' | 'workshop') => void;
  fromDate: string; setFromDate: (v: string) => void; toDate: string; setToDate: (v: string) => void;
}

export function MovementReportFilters(p: MovementReportFiltersProps) {
  const isIn = p.kind === 'stock_in';
  return (
    <div className={styles.fields}>
      {isIn ? (
        <Select label="المورد" value={String(p.supplierId)} onChange={(e) => p.setSupplierId(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">كل الموردين</option>{p.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      ) : (
        <Select label="العميل / المشروع" value={String(p.clientId)} onChange={(e) => p.setClientId(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">كل العملاء</option>{p.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      )}
      {isIn ? (
        <Select label="الخامة" value={p.materialType} onChange={(e) => p.setMaterialType(e.target.value as MaterialType | 'all')}>
          <option value="all">الكل</option><option value="marble">رخام / كوارتز</option><option value="wood">خشب</option>
        </Select>
      ) : (
        <Select label="نوع الصرف" value={p.outMode} onChange={(e) => p.setOutMode(e.target.value as 'all' | 'whole' | 'cut' | 'workshop')}>
          <option value="all">الكل</option><option value="whole">لوح كامل</option><option value="cut">قص جزئي</option><option value="workshop">صرف ورشة</option>
        </Select>
      )}
      <Select label="الفئة" value={String(p.categoryId)} onChange={(e) => p.setCategoryId(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
        <option value="all">كل الفئات</option>{p.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
      <Input label="من تاريخ" type="date" value={p.fromDate} onChange={(e) => p.setFromDate(e.target.value)} />
      <Input label="إلى تاريخ" type="date" value={p.toDate} onChange={(e) => p.setToDate(e.target.value)} />
    </div>
  );
}
