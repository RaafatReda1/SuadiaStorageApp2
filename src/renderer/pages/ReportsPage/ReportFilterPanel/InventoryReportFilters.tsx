import type { Category, MaterialType, StockStatus, Supplier } from '../../../../shared/types/inventory';
import type { ReportType } from '../../../../shared/types/reports';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import styles from './ReportFilterPanel.module.css';

interface InventoryReportFiltersProps {
  reportType: ReportType; suppliers: Supplier[]; categories: Category[];
  materialType: MaterialType | 'all'; setMaterialType: (v: MaterialType | 'all') => void;
  categoryId: number | 'all'; setCategoryId: (v: number | 'all') => void;
  supplierId: number | 'all'; setSupplierId: (v: number | 'all') => void;
  status: StockStatus | 'all'; setStatus: (v: StockStatus | 'all') => void;
  minRemnantLength: string; setMinRemnantLength: (v: string) => void;
}

export function InventoryReportFilters(p: InventoryReportFiltersProps) {
  const showStatus = p.reportType === 'inventory_catalog' || p.reportType === 'low_stock';
  const isRemnants = p.reportType === 'partial_remnants';
  return (
    <div className={styles.fields}>
      <Select label="الخامة" value={p.materialType} onChange={(e) => p.setMaterialType(e.target.value as MaterialType | 'all')}>
        <option value="all">الكل</option><option value="marble">رخام / كوارتز</option><option value="wood">خشب</option>
      </Select>
      <Select label="الفئة" value={String(p.categoryId)} onChange={(e) => p.setCategoryId(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
        <option value="all">كل الفئات</option>{p.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </Select>
      {showStatus && (
        <Select label="المورد الأساسي" value={String(p.supplierId)} onChange={(e) => p.setSupplierId(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">كل الموردين</option>{p.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      )}
      {showStatus && (
        <Select label={p.reportType === 'low_stock' ? 'مستوى التنبيه' : 'الحالة'} value={p.status} onChange={(e) => p.setStatus(e.target.value as StockStatus | 'all')}>
          <option value="all">الكل</option>
          {p.reportType !== 'low_stock' && <option value="متوفر">متوفر</option>}
          <option value="منخفض - اطلب">منخفض - اطلب</option><option value="نفذ">نفذ</option>
        </Select>
      )}
      {isRemnants && (
        <Input label="أقل طول متبقي (سم)" type="number" min={0} value={p.minRemnantLength} onChange={(e) => p.setMinRemnantLength(e.target.value)} placeholder="مثال: 100" />
      )}
    </div>
  );
}
