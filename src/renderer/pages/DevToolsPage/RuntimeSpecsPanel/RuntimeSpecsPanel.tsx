import type { DevStats } from '../../../../shared/types/api';
import { Badge } from '../../../components/common/Badge/Badge';
import { formatUptime } from '../../../utils/formatBytes';
import styles from './RuntimeSpecsPanel.module.css';

export function RuntimeSpecsPanel({ stats }: { stats: DevStats | null }) {
  if (!stats?.runtime) return null;
  const r = stats.runtime;
  const heapPct = r.memoryHeapTotalMb > 0 ? Math.min(100, Math.round((r.memoryHeapUsedMb / r.memoryHeapTotalMb) * 100)) : 0;
  const specs = [
    { label: 'إصدار التطبيق', value: `v${r.appVersion}` },
    { label: 'إصدار Electron', value: r.electronVersion },
    { label: 'إصدار Node.js', value: r.nodeVersion },
    { label: 'إصدار Chromium', value: r.chromeVersion },
    { label: 'محرك V8', value: r.v8Version },
    { label: 'نظام التشغيل والمعمارية', value: `${r.platform} / ${r.arch}` },
    { label: 'مدة التشغيل الحالية', value: formatUptime(r.uptimeSec) },
    { label: 'وضع سجل SQLite', value: r.journalMode.toUpperCase() },
  ];
  return (
    <div className={styles.wrap}>
      <section className={styles.card}>
        <div className={styles.head}>
          <h3 className={styles.h}>استخدام الذاكرة (Memory Heap)</h3>
          <Badge tone={stats.isBackupMode ? 'warn' : 'ok'}>{stats.isBackupMode ? 'وضع نسخة احتياطية' : 'الوضع المباشر'}</Badge>
        </div>
        <div className={styles.memMeta}>
          <span>المستخدمة: <strong className="num">{r.memoryHeapUsedMb} MB</strong> / <span className="num">{r.memoryHeapTotalMb} MB</span></span>
          <span>RSS: <strong className="num">{r.memoryRssMb} MB</strong></span>
        </div>
        <div className={styles.track}><div className={styles.fill} style={{ width: `${heapPct}%` }} /></div>
        <span className={styles.pct}>{heapPct}% من مساحة Heap المحجوزة</span>
      </section>
      <section className={styles.card}>
        <h3 className={styles.h}>مواصفات بيئة التشغيل</h3>
        <div className={styles.grid}>
          {specs.map((s) => (
            <div key={s.label} className={styles.spec}>
              <span className={styles.lbl}>{s.label}</span>
              <code className={styles.val} dir="ltr">{s.value}</code>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
