import { useState } from 'react';
import { Activity, AlertOctagon, Database, Download, FileText, RefreshCw, ShieldCheck, Trash2, Wrench } from 'lucide-react';
import type { DevStats } from '../../../../shared/types/api';
import { Button } from '../../../components/common/Button/Button';
import { formatBytes, formatUptime } from '../../../utils/formatBytes';
import styles from './DevHealthHeader.module.css';

interface DevHealthHeaderProps {
  stats: DevStats | null; loading: boolean; onRefresh: () => void; onExport: () => void;
  onQuickRepair: () => void; onClearBusinessData: () => void;
}

export function DevHealthHeader({ stats, loading, onRefresh, onExport, onQuickRepair, onClearBusinessData }: DevHealthHeaderProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const ec = stats?.errorCounts;
  const openErrors = (ec?.openCrashes ?? 0) + (ec?.openErrors ?? 0) + (ec?.openWarnings ?? 0);
  const health = (ec?.openCrashes ?? 0) > 0 || (stats?.runtime && !stats.runtime.integrityOk) ? 'crash' : openErrors > 0 ? 'warn' : 'ok';
  const healthText = health === 'crash' ? 'انهيار أو تنبيه حرج' : health === 'warn' ? 'يتطلب مراجعة' : 'النظام سليم';
  const totalRecords = stats ? Object.values(stats.tableCounts).reduce((a, b) => a + b, 0) : 0;
  return (
    <section className={styles.wrap}>
      <div className={styles.top}>
        <div className={styles.titleBlock}>
          <div className={styles.titleRow}><h2 className={styles.title}>مركز تشخيص النظام والمطور</h2><span className={`${styles.health} ${styles[health]}`}><i className={styles.dot} />{healthText}</span></div>
          <p className={styles.sub}>مراقبة الأخطاء والانهيارات، سلامة قاعدة البيانات المحلية، وسجل الأحداث الأمنية</p>
        </div>
        <div className={styles.actions}>
          <Button variant="primary" size="sm" onClick={onQuickRepair}><Wrench size={15} /><span>إصلاح سريع للتطبيق</span></Button>
          {!confirmClear ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmClear(true)}><Trash2 size={15} /><span>تفريغ بيانات العمل</span></Button>
          ) : (
            <><Button variant="danger" size="sm" onClick={() => { setConfirmClear(false); onClearBusinessData(); }}>تأكيد مسح المخزون (حفظ الموظفين)</Button><Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>إلغاء</Button></>
          )}
          <Button variant="secondary" size="sm" onClick={onExport}><Download size={15} /><span>تصدير حزمة التشخيص</span></Button>
          <Button variant="ghost" size="sm" onClick={onRefresh} disabled={loading}><RefreshCw size={15} className={loading ? styles.spin : ''} /><span>تحديث</span></Button>
        </div>
      </div>
      <div className={styles.kpis}>
        <div className={styles.tile}><span className={`${styles.ic} ${openErrors > 0 ? styles.icErr : styles.icOk}`}><AlertOctagon size={18} /></span><div><span className={styles.lbl}>الأخطاء المفتوحة</span><strong className={`${styles.val} num`}>{openErrors}</strong><span className={styles.hint}>{ec?.openCrashes ?? 0} انهيار • {ec?.openErrors ?? 0} خطأ</span></div></div>
        <div className={styles.tile}><span className={`${styles.ic} ${(stats?.runtime?.integrityOk ?? true) ? styles.icInfo : styles.icErr}`}><Database size={18} /></span><div><span className={styles.lbl}>حجم قاعدة البيانات</span><strong className={`${styles.val} num`}>{formatBytes(stats?.runtime?.dbSizeBytes ?? 0)}</strong><span className={styles.hint}>{(stats?.runtime?.integrityOk ?? true) ? 'Integrity OK' : 'فشل الفحص'}</span></div></div>
        <div className={styles.tile}><span className={`${styles.ic} ${styles.icLime}`}><Activity size={18} /></span><div><span className={styles.lbl}>الذاكرة (RSS)</span><strong className={`${styles.val} num`}>{stats?.runtime?.memoryRssMb ?? 0} MB</strong><span className={styles.hint}>التشغيل: {formatUptime(stats?.runtime?.uptimeSec ?? 0)}</span></div></div>
        <div className={styles.tile}><span className={`${styles.ic} ${styles.icNeutral}`}><FileText size={18} /></span><div><span className={styles.lbl}>إجمالي السجلات</span><strong className={`${styles.val} num`}>{totalRecords}</strong><span className={styles.hint}><ShieldCheck size={11} /> {stats?.isBackupMode ? 'وضع نسخة احتياطية' : 'القاعدة الحية'}</span></div></div>
      </div>
    </section>
  );
}
