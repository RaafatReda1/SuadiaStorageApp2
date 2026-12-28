import { useState } from 'react';
import { Copy, FileSpreadsheet, FolderOpen, HardDrive, ShieldCheck, Trash2, Upload } from 'lucide-react';
import type { DbMaintenanceAction, DevStats } from '../../../../shared/types/api';
import { Button } from '../../../components/common/Button/Button';
import { TABLE_LABELS_AR } from '../../../utils/auditEventMeta';
import { formatBytes } from '../../../utils/formatBytes';
import styles from './DbOverviewPanel.module.css';

interface DbOverviewPanelProps {
  stats: DevStats | null; busy: DbMaintenanceAction | 'import' | null;
  onMaintenance: (action: DbMaintenanceAction) => void; onReimportTest: () => void; onImportCustom: () => void;
  onClearBusinessData: () => void; onCopy: (text: string, label: string) => void; onShowFolder: (p: string) => void;
}

export function DbOverviewPanel({ stats, busy, onMaintenance, onReimportTest, onImportCustom, onClearBusinessData, onCopy, onShowFolder }: DbOverviewPanelProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  if (!stats) return null;
  const entries = Object.entries(stats.tableCounts);
  const maxVal = Math.max(1, ...entries.map(([, v]) => v));
  const paths = [
    { label: `قاعدة البيانات النشطة (${formatBytes(stats.runtime?.dbSizeBytes ?? 0)})`, path: stats.activeDbPath, copyLbl: 'المسار' },
    { label: `مجلد النسخ الاحتياطي (WAL: ${formatBytes(stats.runtime?.walSizeBytes ?? 0)})`, path: stats.defaultBackupsDir, copyLbl: 'مسار النسخ' },
  ];
  return (
    <div className={styles.wrap}>
      <section className={styles.card}><h3 className={styles.h}>مسارات التخزين المحلية</h3>
        {paths.map((p) => <div key={p.copyLbl} className={styles.pathRow}><span className={styles.pLbl}>{p.label}</span><div className={styles.pVal}><code dir="ltr">{p.path}</code><button type="button" className={styles.ic} onClick={() => onCopy(p.path, p.copyLbl)}><Copy size={13} /></button><button type="button" className={styles.ic} onClick={() => onShowFolder(p.path)}><FolderOpen size={13} /></button></div></div>)}
      </section>
      <section className={styles.card}><h3 className={styles.h}>إحصائيات الجداول ({entries.length} جدول)</h3>
        <div className={styles.grid}>{entries.map(([k, v]) => <div key={k} className={styles.tbl}><div className={styles.tblTop}><span className={styles.tblAr}>{TABLE_LABELS_AR[k] ?? k}</span><strong className={`${styles.tblCnt} num`}>{v}</strong></div><code className={styles.tblKey} dir="ltr">{k}</code><div className={styles.bar}><span style={{ width: `${Math.max(4, Math.round((v / maxVal) * 100))}%` }} /></div></div>)}</div>
      </section>
      <section className={styles.card}><h3 className={styles.h}>الصيانة واستيراد البيانات</h3>
        <div className={styles.dock}>
          <Button variant="secondary" size="sm" disabled={Boolean(busy)} onClick={() => onMaintenance('integrity_check')}><ShieldCheck size={15} /><span>{busy === 'integrity_check' ? 'جاري الفحص...' : 'فحص السلامة'}</span></Button>
          <Button variant="secondary" size="sm" disabled={Boolean(busy)} onClick={() => onMaintenance('vacuum')}><HardDrive size={15} /><span>{busy === 'vacuum' ? 'جاري الضغط...' : 'ضغط القاعدة (VACUUM)'}</span></Button>
          <Button variant="secondary" size="sm" disabled={Boolean(busy)} onClick={() => onMaintenance('wal_checkpoint')}><HardDrive size={15} /><span>{busy === 'wal_checkpoint' ? 'جاري التفريغ...' : 'تفريغ WAL'}</span></Button>
          <Button variant="primary" size="sm" disabled={Boolean(busy)} onClick={onReimportTest}><FileSpreadsheet size={15} /><span>إعادة استيراد MainAppFormula.xlsx</span></Button>
          <Button variant="ghost" size="sm" disabled={Boolean(busy)} onClick={onImportCustom}><Upload size={15} /><span>استيراد ملف Excel آخر</span></Button>
          {!confirmClear ? (
            <Button variant="danger" size="sm" disabled={Boolean(busy)} onClick={() => setConfirmClear(true)}><Trash2 size={15} /><span>تفريغ بيانات العمل (حفظ الموظفين)</span></Button>
          ) : (
            <div className={styles.confirmBox}>
              <span>سيُحفظ نسخ أمان ويُمسح المخزون والحركات فقط:</span>
              <Button variant="danger" size="sm" disabled={Boolean(busy)} onClick={() => { setConfirmClear(false); onClearBusinessData(); }}>تأكيد المسح النهائي</Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmClear(false)}>إلغاء</Button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
