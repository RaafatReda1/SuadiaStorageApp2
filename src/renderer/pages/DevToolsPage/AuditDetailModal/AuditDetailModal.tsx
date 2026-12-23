import { Copy } from 'lucide-react';
import type { AuditLogRow } from '../../../../shared/types/api';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { Modal } from '../../../components/common/Modal/Modal';
import { getAuditEventMeta } from '../../../utils/auditEventMeta';
import { formatDate } from '../../../utils/formatDate';
import styles from './AuditDetailModal.module.css';

interface AuditDetailModalProps {
  log: AuditLogRow | null;
  onClose: () => void;
  onCopy: (text: string) => void;
}

function prettyJson(raw: string | null): string {
  if (!raw) return '';
  try { return JSON.stringify(JSON.parse(raw), null, 2); }
  catch { return raw; }
}

export function AuditDetailModal({ log, onClose, onCopy }: AuditDetailModalProps) {
  const meta = log ? getAuditEventMeta(log.action) : null;
  const formatted = prettyJson(log?.payloadJson ?? null);
  return (
    <Modal open={Boolean(log)} title={log ? `تفاصيل الحدث #${log.id}` : ''} wide onClose={onClose}>
      {log && meta && (
        <div className={styles.wrap}>
          <div className={styles.summaryRow}><Badge tone={meta.tone}>{meta.labelAr}</Badge><strong className={styles.summary}>{log.summaryAr}</strong></div>
          <div className={styles.grid}>
            <div className={styles.item}><span>المستخدم</span><strong>{log.staffName}</strong></div>
            <div className={styles.item}><span>التاريخ والوقت</span><strong>{formatDate(log.createdAt)}</strong></div>
            <div className={styles.item}><span>مفتاح العملية</span><code dir="ltr">{log.action}</code></div>
            <div className={styles.item}><span>الكيان / المعرّف</span><code dir="ltr">{log.entityType}{log.entityId ? ` #${log.entityId}` : ''}</code></div>
          </div>
          {formatted ? (
            <div className={styles.payloadWrap}><h4>بيانات الحدث (Payload JSON)</h4><pre className={styles.pre} dir="ltr">{formatted}</pre></div>
          ) : (
            <p className={styles.empty}>لا توجد بيانات JSON إضافية مسجّلة لهذا الحدث.</p>
          )}
          <div className={styles.actions}>
            {formatted && <Button variant="secondary" size="sm" onClick={() => onCopy(formatted)}><Copy size={14} /><span>نسخ JSON</span></Button>}
            <Button variant="ghost" size="sm" onClick={onClose}>إغلاق</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
