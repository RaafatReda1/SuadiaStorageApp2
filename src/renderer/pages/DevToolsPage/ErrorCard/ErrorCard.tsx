import { CheckCircle2, Eye } from 'lucide-react';
import type { AppErrorRow } from '../../../../shared/types/api';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { ERROR_SEVERITY_META, ERROR_SOURCE_LABELS } from '../../../utils/errorSeverityMeta';
import { formatDate } from '../../../utils/formatDate';
import styles from './ErrorCard.module.css';

interface ErrorCardProps {
  err: AppErrorRow;
  onInspect: (err: AppErrorRow) => void;
  onResolve: (id: number) => void;
}

export function ErrorCard({ err, onInspect, onResolve }: ErrorCardProps) {
  const meta = ERROR_SEVERITY_META[err.severity];
  return (
    <article
      className={`${styles.card} ${styles[err.severity]} ${err.status === 'resolved' ? styles.resolved : ''}`}
      style={{ borderInlineStartColor: meta.accent }}
    >
      <div className={styles.head}>
        <div className={styles.badges}>
          <Badge tone={meta.tone}>{meta.labelAr}</Badge>
          <span className={styles.src}>{ERROR_SOURCE_LABELS[err.source]}</span>
          <code className={styles.code} dir="ltr">{err.code}</code>
          {err.occurrences > 1 && <span className={`${styles.occ} num`}>×{err.occurrences}</span>}
        </div>
        <span className={styles.time}>{formatDate(err.lastSeenAt)}</span>
      </div>
      <p className={styles.msg}>{err.message}</p>
      <div className={styles.foot}>
        <Button variant="secondary" size="sm" onClick={() => onInspect(err)}><Eye size={14} /><span>معاينة التقرير</span></Button>
        {err.status === 'open'
          ? <Button variant="ghost" size="sm" onClick={() => onResolve(err.id)}><CheckCircle2 size={14} /><span>تم الحل</span></Button>
          : <Badge tone="ok">محلول</Badge>}
      </div>
    </article>
  );
}
