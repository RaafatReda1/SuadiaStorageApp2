import { useMemo, useState } from 'react';
import { Eye, ScrollText, Search } from 'lucide-react';
import type { AuditLogRow } from '../../../../shared/types/api';
import { Badge } from '../../../components/common/Badge/Badge';
import { EmptyState } from '../../../components/common/EmptyState/EmptyState';
import { AUDIT_CATEGORY_LABELS, getAuditEventMeta, type AuditCategory } from '../../../utils/auditEventMeta';
import { formatDate } from '../../../utils/formatDate';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import styles from './AuditLogPanel.module.css';

interface AuditLogPanelProps { logs: AuditLogRow[]; onInspect: (log: AuditLogRow) => void; }
const CATS: Array<AuditCategory | 'all'> = ['all', 'security', 'movements', 'critical', 'system'];

export function AuditLogPanel({ logs, onInspect }: AuditLogPanelProps) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<AuditCategory | 'all'>('all');
  const filtered = useMemo(() => logs.filter((l) => (cat === 'all' || getAuditEventMeta(l.action).category === cat) && fuzzyMatchArabic(query, `${l.summaryAr} ${l.staffName} ${l.action} ${l.entityType}`)), [logs, query, cat]);
  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.searchBox}><Search size={15} className={styles.sIcon} /><input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في الأحداث أو المستخدم أو نوع العملية..." /></div>
        <div className={styles.pills}>{CATS.map((c) => <button key={c} type="button" className={`${styles.pill} ${cat === c ? styles.active : ''}`} onClick={() => setCat(c)}>{AUDIT_CATEGORY_LABELS[c]}</button>)}</div>
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={<ScrollText size={28} />} title="لا توجد أحداث مطابقة" description="جرّب تغيير الفئة أو مسح كلمة البحث" />
      ) : (
        <div className={styles.list}>{filtered.map((l) => {
          const meta = getAuditEventMeta(l.action);
          return (
            <button key={l.id} type="button" className={`${styles.row} ${meta.highlightRow ? styles.hl : ''}`} style={{ borderInlineStartColor: meta.accent }} onClick={() => onInspect(l)}>
              <div className={styles.main}><Badge tone={meta.tone}>{meta.labelAr}</Badge><span className={styles.summary}>{l.summaryAr}</span></div>
              <div className={styles.right}><span className={styles.meta}>{l.staffName} • {formatDate(l.createdAt)}</span><Eye size={14} className={styles.eye} /></div>
            </button>
          );
        })}</div>
      )}
    </div>
  );
}
