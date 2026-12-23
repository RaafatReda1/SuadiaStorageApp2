import { ArrowDownToLine, FileBarChart, Scissors } from 'lucide-react';
import type { AppPageId } from '../../../utils/rolePermissions';
import styles from './QuickActionsStrip.module.css';

const ACTIONS: { title: string; sub: string; page: AppPageId; icon: typeof Scissors }[] = [
  { title: 'استلمت شحنة جديدة؟', sub: 'سجّل الوارد أو أضف صنفاً ومورداً جديداً فوراً', page: 'stock_in', icon: ArrowDownToLine },
  { title: 'عميل يطلب مقاساً معيناً؟', sub: 'ابحث بصرياً واقص 1D أو 2D مع حساب السعر', page: 'explorer', icon: Scissors },
  { title: 'تحتاج تقريراً أو PDF؟', sub: 'صفّ البيانات وصدّر Excel أو PDF بتنسيق شرطي', page: 'reports', icon: FileBarChart },
];

export function QuickActionsStrip({ onJump }: { onJump: (p: AppPageId) => void }) {
  return (
    <div className={styles.grid}>
      {ACTIONS.map(({ title, sub, page, icon: Icon }) => (
        <button key={page} type="button" className={styles.card} onClick={() => onJump(page)}>
          <span className={styles.ic}><Icon size={19} /></span>
          <div className={styles.txt}><strong>{title}</strong><span>{sub}</span></div>
        </button>
      ))}
    </div>
  );
}
