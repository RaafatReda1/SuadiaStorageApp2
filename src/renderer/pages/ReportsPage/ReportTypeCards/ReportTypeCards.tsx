import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Building2, Layers, PieChart, Scissors, UserCheck } from 'lucide-react';
import type { ReportType } from '../../../../shared/types/reports';
import styles from './ReportTypeCards.module.css';

const TYPES: { id: ReportType; label: string; icon: typeof Layers }[] = [
  { id: 'inventory_catalog', label: 'دليل المخزون', icon: Layers },
  { id: 'stock_in', label: 'حركة الوارد', icon: ArrowDownToLine },
  { id: 'stock_out', label: 'حركة المنصرف', icon: ArrowUpFromLine },
  { id: 'partial_remnants', label: 'البواقي المقصوصة', icon: Scissors },
  { id: 'low_stock', label: 'منخفض / نفذ', icon: AlertTriangle },
  { id: 'category_summary', label: 'ملخص الفئات', icon: PieChart },
  { id: 'clients_summary', label: 'تقرير العملاء', icon: UserCheck },
  { id: 'suppliers_summary', label: 'تقرير الموردين', icon: Building2 },
];

export function ReportTypeCards({ value, onChange }: { value: ReportType; onChange: (t: ReportType) => void }) {
  return (
    <div className={styles.grid}>
      {TYPES.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" className={`${styles.card} ${value === id ? styles.active : ''}`} onClick={() => onChange(id)}>
          <Icon size={17} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
