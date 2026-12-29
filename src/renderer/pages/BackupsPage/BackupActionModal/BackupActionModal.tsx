import { AlertTriangle, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import type { BackupManifest } from '../../../../shared/types/backup';
import { Button } from '../../../components/common/Button/Button';
import { Modal } from '../../../components/common/Modal/Modal';
import styles from './BackupActionModal.module.css';

interface BackupActionModalProps {
  action: { kind: 'restore' | 'delete'; manifest: BackupManifest } | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function BackupActionModal({ action, busy, onClose, onConfirm }: BackupActionModalProps) {
  const isRestore = action?.kind === 'restore';
  const m = action?.manifest;
  return (
    <Modal open={Boolean(action)} title={isRestore ? 'استيراد والعمل على النسخة الاحتياطية' : 'تأكيد حذف النسخة الاحتياطية'} onClose={onClose}>
      {m && (
        <div className={styles.wrap}>
          <div className={`${styles.alert} ${isRestore ? styles.warn : styles.err}`}>
            <AlertTriangle size={20} />
            <div>
              <strong>{isRestore ? 'سيتم استبدال بيانات العمل الحالية بهذه النسخة' : 'حذف نهائي لملف النسخة الاحتياطية'}</strong>
              <p>{isRestore ? `سيتم نقل التطبيق للعمل على بيانات «${m.folderName}» (${m.counts.boards} صنف، ${m.counts.stockIn} وارد، ${m.counts.stockOut} منصرف).` : `هل أنت متأكد من حذف «${m.folderName}» نهائياً من القرص؟ لن تتأثر بيانات التطبيق الحالية.`}</p>
            </div>
          </div>
          {isRestore && <div className={styles.safe}><ShieldCheck size={17} /><span>سيتم تلقائياً إنشاء <strong>نسخة أمان كاملة</strong> من بياناتك الحالية قبل التبديل، مع بقاء حسابات الموظفين والإعدادات كما هي.</span></div>}
          <div className={styles.acts}>
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>إلغاء</Button>
            <Button type="button" variant={isRestore ? 'primary' : 'danger'} disabled={busy} onClick={onConfirm}>
              {isRestore ? <RefreshCw size={14} /> : <Trash2 size={14} />}
              <span>{busy ? 'جاري التنفيذ...' : isRestore ? 'حفظ نسخة أمان والعمل عليها' : 'تأكيد حذف النسخة نهائياً'}</span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
