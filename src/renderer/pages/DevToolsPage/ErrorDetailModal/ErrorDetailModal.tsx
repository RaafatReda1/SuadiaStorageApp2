import { CheckCircle2, Copy } from 'lucide-react';
import type { AppErrorRow } from '../../../../shared/types/api';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { Modal } from '../../../components/common/Modal/Modal';
import { ERROR_SEVERITY_META, ERROR_SOURCE_LABELS, formatErrorReportMarkdown } from '../../../utils/errorSeverityMeta';
import { formatDate } from '../../../utils/formatDate';
import styles from './ErrorDetailModal.module.css';

interface ErrorDetailModalProps {
  error: AppErrorRow | null;
  onClose: () => void;
  onCopy: (text: string) => void;
  onResolve: (id: number) => void;
}

export function ErrorDetailModal({ error, onClose, onCopy, onResolve }: ErrorDetailModalProps) {
  const meta = error ? ERROR_SEVERITY_META[error.severity] : null;
  return (
    <Modal open={Boolean(error)} title={error ? `تقرير الخطأ #${error.id}` : ''} wide onClose={onClose}>
      {error && meta && (
        <div className={styles.wrap}>
          <div className={styles.metaGrid}>
            <div className={styles.metaItem}><span>الشدة</span><Badge tone={meta.tone}>{meta.labelAr}</Badge></div>
            <div className={styles.metaItem}><span>المصدر</span><strong>{ERROR_SOURCE_LABELS[error.source]}</strong></div>
            <div className={styles.metaItem}><span>الكود</span><code dir="ltr">{error.code}</code></div>
            <div className={styles.metaItem}><span>التكرار</span><strong className="num">×{error.occurrences}</strong></div>
            <div className={styles.metaItem}><span>أول ظهور</span><strong>{formatDate(error.createdAt)}</strong></div>
            <div className={styles.metaItem}><span>آخر ظهور</span><strong>{formatDate(error.lastSeenAt)}</strong></div>
          </div>
          <div className={styles.section}><h4>رسالة الخطأ</h4><p className={styles.msg}>{error.message}</p></div>
          {error.stack && <div className={styles.section}><h4>Stack Trace</h4><pre className={styles.pre} dir="ltr">{error.stack}</pre></div>}
          {error.contextJson && <div className={styles.section}><h4>السياق (Context JSON)</h4><pre className={styles.pre} dir="ltr">{error.contextJson}</pre></div>}
          <div className={styles.actions}>
            <Button variant="secondary" size="sm" onClick={() => onCopy(formatErrorReportMarkdown(error))}><Copy size={14} /><span>نسخ التقرير</span></Button>
            {error.status === 'open' && (
              <Button size="sm" onClick={() => { onResolve(error.id); onClose(); }}><CheckCircle2 size={14} /><span>تحديد كمحلول</span></Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
