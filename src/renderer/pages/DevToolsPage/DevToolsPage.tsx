import { FileSpreadsheet, RefreshCw } from 'lucide-react';
import { Button } from '../../components/common/Button/Button';
import { Card } from '../../components/common/Card/Card';
import { useDevTools } from '../../hooks/useDevTools';
import { formatDate } from '../../utils/formatDate';
import styles from './DevToolsPage.module.css';

interface DevToolsPageProps {
  reloadKey: number; onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
}

export function DevToolsPage({ reloadKey, onChanged, onToast }: DevToolsPageProps) {
  const { stats, logs, reload } = useDevTools(true, reloadKey);
  const reimport = async () => {
    try {
      const res = await window.sdnApi.dev.importExcelFile({ useBundledTestFile: true, replaceExisting: true });
      onToast(`تمت إعادة استيراد بيانات الاختبار (${res.boardsImported} صنف — ${res.totalWholeQty} لوح)`, 'ok');
      onChanged(); void reload();
    } catch (err) { onToast(err instanceof Error ? err.message : 'فشل الاستيراد', 'err'); }
  };
  return (
    <div className={styles.page}>
      <Card className={styles.info}>
        <div className={styles.head}>
          <h3 className={styles.h}>حالة قاعدة البيانات المحلية</h3>
          <div className={styles.actions}>
            <Button variant="secondary" size="sm" onClick={reimport}><FileSpreadsheet size={15} /> إعادة استيراد MainAppFormula.xlsx</Button>
            <Button variant="ghost" size="sm" onClick={() => void reload()}><RefreshCw size={15} /></Button>
          </div>
        </div>
        {stats && <div className={styles.meta}><span>المسار النشط: <code dir="ltr">{stats.activeDbPath}</code></span><span>مجلد النسخ: <code dir="ltr">{stats.defaultBackupsDir}</code></span></div>}
        {stats && <div className={styles.counts}>{Object.entries(stats.tableCounts).map(([k, v]) => <div key={k} className={styles.chip}><strong>{k}</strong><span className="num">{v}</span></div>)}</div>}
      </Card>
      <Card className={styles.logs}>
        <h3 className={styles.h}>سجل العمليات (Audit Logs)</h3>
        {logs.map((l) => <div key={l.id} className={styles.logRow}><span>{l.summaryAr}</span><span className={styles.muted}>{l.staffName} • {formatDate(l.createdAt)}</span></div>)}
      </Card>
    </div>
  );
}
