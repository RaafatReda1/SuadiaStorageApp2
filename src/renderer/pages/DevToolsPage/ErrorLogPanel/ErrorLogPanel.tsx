import { useMemo, useState } from 'react';
import { FlaskConical, Search, ShieldCheck, Trash2 } from 'lucide-react';
import type { AppErrorRow, AppErrorSeverity } from '../../../../shared/types/api';
import { Button } from '../../../components/common/Button/Button';
import { EmptyState } from '../../../components/common/EmptyState/EmptyState';
import { ERROR_SEVERITY_META } from '../../../utils/errorSeverityMeta';
import { ErrorCard } from '../ErrorCard/ErrorCard';
import styles from './ErrorLogPanel.module.css';

interface ErrorLogPanelProps {
  errors: AppErrorRow[]; onInspect: (err: AppErrorRow) => void;
  onResolve: (id: number) => void; onClearResolved: () => void; onSimulate: (sev: AppErrorSeverity) => void;
}
const SIM_ORDER: AppErrorSeverity[] = ['crash', 'error', 'warning'];

export function ErrorLogPanel({ errors, onInspect, onResolve, onClearResolved, onSimulate }: ErrorLogPanelProps) {
  const [sev, setSev] = useState<AppErrorSeverity | 'all'>('all');
  const [status, setStatus] = useState<'open' | 'resolved' | 'all'>('open');
  const [query, setQuery] = useState('');
  const [simIdx, setSimIdx] = useState(0);
  const filtered = useMemo(() => errors.filter((e) => (status === 'all' || e.status === status) && (sev === 'all' || e.severity === sev) && (!query.trim() || `${e.code} ${e.message} ${e.source}`.toLowerCase().includes(query.trim().toLowerCase()))), [errors, sev, status, query]);
  const resolvedCount = errors.filter((e) => e.status === 'resolved').length;
  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.searchBox}><Search size={15} className={styles.sIcon} /><input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث بالكود أو الرسالة أو المصدر..." /></div>
        <div className={styles.pills}>{(['all', 'crash', 'error', 'warning'] as const).map((k) => <button key={k} type="button" className={`${styles.pill} ${sev === k ? styles.pillActive : ''}`} onClick={() => setSev(k)}>{k === 'all' ? 'الكل' : ERROR_SEVERITY_META[k].labelAr}</button>)}</div>
        <div className={styles.acts}>
          <select className={styles.select} value={status} onChange={(e) => setStatus(e.target.value as 'open' | 'resolved' | 'all')}><option value="open">المفتوحة فقط</option><option value="resolved">المحلولة فقط</option><option value="all">جميع الحالات</option></select>
          <Button variant="secondary" size="sm" onClick={() => { onSimulate(SIM_ORDER[simIdx % 3]); setSimIdx((i) => i + 1); }}><FlaskConical size={14} /><span>محاكاة خطأ</span></Button>
          {resolvedCount > 0 && <Button variant="ghost" size="sm" onClick={onClearResolved}><Trash2 size={14} /><span>مسح المحلولة ({resolvedCount})</span></Button>}
        </div>
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={<ShieldCheck size={28} />} title="لا توجد أخطاء أو انهيارات مطابقة" description="سيتم التقاط أي أخطاء غير متوقعة في الواجهة أو العملية الرئيسية وعرضها هنا فوراً" />
      ) : (
        <div className={styles.list}>{filtered.map((err) => <ErrorCard key={err.id} err={err} onInspect={onInspect} onResolve={onResolve} />)}</div>
      )}
    </div>
  );
}
