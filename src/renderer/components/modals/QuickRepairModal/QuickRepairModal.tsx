import { CheckCircle2, Loader2, ShieldCheck, Wrench } from 'lucide-react';
import { Button } from '../../common/Button/Button';
import { Modal } from '../../common/Modal/Modal';
import styles from './QuickRepairModal.module.css';

export interface RepairReport {
  running: boolean;
  ok: boolean;
  fixedItems: number;
  integrityOk: boolean;
  needsRestart: boolean;
  summaryAr: string;
}

interface QuickRepairModalProps {
  open: boolean;
  report: RepairReport | null;
  onClose: () => void;
  onReloadPage: () => void;
}

export function QuickRepairModal({ open, report, onClose, onReloadPage }: QuickRepairModalProps) {
  const r = report;
  const steps = ['فحص سلامة قاعدة البيانات والملفات', 'تصحيح الأرصدة والبواقي العالقة', 'تحديث الواجهة والبيانات الحية'];
  return (
    <Modal open={open} title="الإصلاح السريع وفحص النظام" onClose={onClose}>
      <div className={styles.wrap}>
        <div className={`${styles.hero} ${r?.running ? styles.heroBusy : r?.ok ? styles.heroOk : styles.heroWarn}`}>
          <div className={styles.hIc}>{r?.running ? <Loader2 size={24} className={styles.spin} /> : r?.ok ? <ShieldCheck size={24} /> : <Wrench size={24} />}</div>
          <div>
            <strong>{r?.running ? 'جاري فحص وإصلاح التطبيق...' : r?.ok ? 'التطبيق يعمل بكفاءة وأمان' : 'تم تحديث الواجهة بنجاح'}</strong>
            <span>{r?.summaryAr ?? 'يتم الآن التحقق من سلامة البيانات وإزالة أي تعليق.'}</span>
          </div>
        </div>
        <div className={styles.steps}>
          {steps.map((lbl) => (
            <div key={lbl} className={styles.step}>
              {r?.running ? <Loader2 size={15} className={styles.spin} /> : <CheckCircle2 size={16} className={styles.okIc} />}
              <span>{lbl}</span>
            </div>
          ))}
        </div>
        <div className={styles.foot}>
          {r?.needsRestart && <Button variant="secondary" size="sm" onClick={onReloadPage}>إعادة تحميل الواجهة</Button>}
          <Button size="sm" disabled={r?.running} onClick={onClose}>تم، متابعة العمل</Button>
        </div>
      </div>
    </Modal>
  );
}
