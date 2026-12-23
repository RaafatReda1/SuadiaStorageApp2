import { RotateCcw } from 'lucide-react';
import type { Category, MaterialType, StockStatus } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import { Select } from '../../../components/common/Select/Select';
import styles from './ReportFilterPanel.module.css';

interface ReportFilterPanelProps {
  categories: Category[]; fromDate: string; setFromDate: (v: string) => void;
  toDate: string; setToDate: (v: string) => void; materialType: MaterialType | 'all'; setMaterialType: (v: MaterialType | 'all') => void;
  categoryId: number | 'all'; setCategoryId: (v: number | 'all') => void; status: StockStatus | 'all'; setStatus: (v: StockStatus | 'all') => void;
  searchText: string; setSearchText: (v: string) => void; onClear: () => void;
}

export function ReportFilterPanel(p: ReportFilterPanelProps) {
  const setPreset = (days: number | 'all' | 'month') => {
    if (days === 'all') { p.setFromDate(''); p.setToDate(''); return; }
    const now = new Date();
    const start = days === 'month' ? new Date(now.getFullYear(), now.getMonth(), 1) : new Date(now.getTime() - days * 86400000);
    p.setFromDate(start.toISOString().slice(0, 10)); p.setToDate(now.toISOString().slice(0, 10));
  };
  return (
    <div className={styles.wrap}>
      <div className={styles.presets}>
        <span className={styles.pLbl}>فترة سريعة:</span>
        <button type="button" className={styles.chip} onClick={() => setPreset('all')}>الكل</button>
        <button type="button" className={styles.chip} onClick={() => setPreset(7)}>آخر 7 أيام</button>
        <button type="button" className={styles.chip} onClick={() => setPreset('month')}>هذا الشهر</button>
        <button type="button" className={styles.chip} onClick={() => setPreset(365)}>آخر سنة</button>
      </div>
      <div className={styles.grid}>
        <Input label="بحث ذكي" value={p.searchText} onChange={(e) => p.setSearchText(e.target.value)} placeholder="اسم، كود، مورد، عميل..." />
        <Select label="الخامة" value={p.materialType} onChange={(e) => p.setMaterialType(e.target.value as MaterialType | 'all')}>
          <option value="all">الكل</option><option value="marble">رخام / كوارتز</option><option value="wood">خشب</option>
        </Select>
        <Select label="الفئة" value={String(p.categoryId)} onChange={(e) => p.setCategoryId(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
          <option value="all">كل الفئات</option>{p.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select label="الحالة" value={p.status} onChange={(e) => p.setStatus(e.target.value as StockStatus | 'all')}>
          <option value="all">الكل</option><option value="متوفر">متوفر</option><option value="منخفض - اطلب">منخفض - اطلب</option><option value="نفذ">نفذ</option>
        </Select>
        <Input label="من تاريخ" type="date" value={p.fromDate} onChange={(e) => p.setFromDate(e.target.value)} />
        <Input label="إلى تاريخ" type="date" value={p.toDate} onChange={(e) => p.setToDate(e.target.value)} />
        <Button variant="danger" size="sm" className={styles.clear} onClick={p.onClear}><RotateCcw size={15} /> مسح</Button>
      </div>
    </div>
  );
}